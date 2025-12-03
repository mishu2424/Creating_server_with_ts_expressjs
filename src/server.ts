import express, { NextFunction, Request, Response } from "express";
import { Pool } from "pg";
import dotenv from "dotenv";
import path from "path";
import fs from "fs";
const app = express();
const port = 5000;
dotenv.config({ path: path.join(process.cwd(), ".env") });
// to parse json type data sent from client side
app.use(express.json());
// to parse fromData
app.use(express.urlencoded());

const pool = new Pool({
  connectionString: `${process.env.connectionString}`,
});

/* 
    SERIAL
    -Auto-incrementing integer starting from 1
    -Automatically generates unique IDs for each row
    -Use this for: Primary keys (unique identifiers)
    -Example values: 1, 2, 3, 4, 5...
    When to use:
    -Always use for id column to uniquely identify each record
    
    VARCHAR(n)
    -Variable length text with a maximum limit
    -VARCHAR(100) = can store up to 100 characters
    -Uses only the space needed (if you store 10 characters, it uses 10 spaces)
    
    When to use:
    -Names, emails, phone numbers, usernames
    -When you know the max length
    -Shorter text with a predictable limit

    TEXT
    -Variable length text with no maximum limit
    -Can store very long content
    -Use as much space as needed
    
    When to use:
    -Long descriptions, addresses, comments, bio
    -When you don't know the max length
    -Longer text content

    INT
    -Whole numbers (no decimals)
    -Can store values from -2,147,483,648 to 2,147,483,647

    When to use:
    -Age, count, quantity, numbers without decimals

    TIMESTAMP
    Stores date and time information
    -DEFAULT NOW() = automatically sets current date/time when row is created
    -Format: 2024-11-30 14:35:22
    
    When to use:
    -Track when records are created or modified
    -created_at = when the record was first inserted
    -updated_at = when the record was last modified

    NOT NULL
    -Means the column must have a value
    -Cannot be empty or null

    Without NOT NULL: You can insert a row without providing this field
    With NOT NULL: You must provide a value, or it will error
    
    Difference between VARCHAR vs TEXT?
    -VARCHAR = Short text with a limit (names, emails, phones)
    -TEXT = Long text with no limit (addresses, descriptions, bio)
    */
const initDB = async () => {
  await pool.query(`
        CREATE TABLE IF NOT EXISTS users(
        id SERIAL PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        email VARCHAR(100) UNIQUE NOT NULL,
        age INT,
        phone VARCHAR(15),
        address TEXT,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
        )
        `);
  await pool.query(`
        CREATE TABLE IF NOT EXISTS todos(
        id SERIAL PRIMARY KEY,
        user_id INT REFERENCES users(id) ON DELETE CASCADE,
        title VARCHAR(200) NOT NULL,
        description TEXT,
        completed BOOLEAN DEFAULT false,
        due_date DATE,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
        )
        `);
};

initDB();

// Middleware
const logger = (req: Request, res: Response, next: NextFunction) => {
  const loggerTime = `Timestamp: ${Date.now()}, hit url${
    req?.url
  }, for method ${req?.method}\n`;
  const filePath = path.join(process.cwd(), "/src/server.txt");
  if (!fs.existsSync(filePath)) {
    fs.writeFileSync(filePath, loggerTime);
  } else {
    fs.appendFileSync(filePath, loggerTime);
  }
  next();
};

app.get("/", logger, (req: Request, res: Response) => {
  res.send("Hello World!");
});

app.post("/", async (req: Request, res: Response) => {
  console.log(req?.body);
  res.status(201).json({
    success: true,
    message: "Successfully hit the api.",
  });
});

// get all users
app.get("/users", async (req: Request, res: Response) => {
  try {
    const result = await pool.query(`SELECT * from users`);
    res.status(200).json({
      success: true,
      message: "Data found",
      data: result.rows,
    });
  } catch (err: any) {
    res.status(500).json({
      success: false,
      message: err.message,
      errorData: err,
    });
  }
});

// get single user
app.get("/users/:id", async (req: Request, res: Response) => {
  try {
    const result = await pool.query(`SELECT * from users WHERE id=$1`, [
      req?.params?.id,
    ]);

    if (result?.rows?.length === 0) {
      res.status(500).json({
        success: false,
        data: "No user found!",
      });
    } else {
      res.status(200).json({
        success: true,
        data: result?.rows?.[0],
      });
    }
  } catch (err: any) {
    res.status(500).json({
      success: false,
      message: err.message,
      errorData: err,
    });
  }
});

// inserting users
app.post("/users", async (req: Request, res: Response) => {
  const { name, email } = req?.body;
  try {
    const result = await pool.query(
      `INSERT INTO users(name,email) VALUES($1, $2) RETURNING *`,
      [name, email]
    );
    res.status(201).json({
      success: true,
      message: "Data has been posted",
      data: result.rows[0],
    });
  } catch (err: any) {
    res.status(500).json({
      success: false,
      message: err.message,
    });
  }
});

// update users
app.put(`/users/:id`, async (req: Request, res: Response) => {
  const { name, email } = req?.body;
  try {
    const result = await pool.query(
      `UPDATE users set name=$1, email=$2 WHERE id=$3 RETURNING *`,
      [name, email, req?.params?.id]
    );

    console.log(result);

    if (result?.rows?.length === 0) {
      res.status(500).json({
        success: false,
        data: "No user found!",
      });
    } else {
      res.status(201).json({
        success: true,
        message: "Data updated",
      });
    }
  } catch (err: any) {
    res.status(500).json({
      success: false,
      message: err.message,
      errorData: err,
    });
  }
});

// delete users
app.delete("/users/:id", async (req: Request, res: Response) => {
  try {
    const result = await pool.query(`DELETE FROM users WHERE id=$1`, [
      req?.params?.id,
    ]);

    if (result?.rowCount === 0) {
      res.status(204).json({
        success: false,
        data: "No data to be deleted",
      });
    } else {
      res.status(200).json({
        success: true,
        data: null,
      });
    }
  } catch (err: any) {
    res.status(500).json({
      success: false,
      message: err.message,
      errorData: err,
    });
  }
});

// todos

// get all todos
app.get("/todos", async (req: Request, res: Response) => {
  try {
    const result = await pool.query(`SELECT * from todos`);
    res.status(200).json({
      success: true,
      message: "SUccessfully fetched the data",
      data: result.rows,
    });
  } catch (err: any) {
    res.status(500).json({
      success: false,
      message: err.message,
      errorData: err,
    });
  }
});

app.post("/todos", async (req: Request, res: Response) => {
  const { user_id, title } = req?.body;
  try {
    const result = await pool.query(
      `INSERT INTO todos(user_id,title) VALUES($1,$2) RETURNING *`,
      [user_id, title]
    );
    if (result?.rows?.length === 0) {
      res.status(500).json({
        success: false,
        message: "No data found!!",
      });
    } else {
      res.status(201).json({
        success: true,
        message: "Todo has been created",
        data: result?.rows[0],
      });
    }
  } catch (err: any) {
    res.status(500).json({
      success: false,
      message: err.message,
      errorData: err,
    });
  }
});

app.put("/todos/:id", async (req: Request, res: Response) => {
  const { user_id, title } = req?.body;
  try {
    const result = await pool.query(
      `UPDATE todos set user_id=$1, title=$2 WHERE id=$3 RETURNING *`,
      [user_id, title, req?.params?.id]
    );

    if (result.rows.length === 0) {
      res.status(500).json({
        success: false,
        message: "No data found",
      });
    } else {
      res.status(200).json({
        success: true,
        message: "Data has been updated",
        data: result?.rows[0],
      });
    }
  } catch (err: any) {
    res.status(500).json({
      success: false,
      message: err.message,
      errorData: err,
    });
  }
});

app.delete("/todos/:id", async (req: Request, res: Response) => {
  try {
    const result = await pool.query(`DELETE FROM todos WHERE id=$1`, [
      req?.params?.id,
    ]);

    if(result?.rowCount===0){
      res.status(500).json({
        success:false,
        message:"No data found to be deleted",
      })
    }else{
      res.status(200).json({
        success:true,
        message:'Successfully deleted the data',
      })
    }
  } catch (err: any) {
    res.status(500).json({
      success: false,
      message: err.message,
      data: err,
    });
  }
});

// for not found url
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Data not found for method ${req.method} hitting url ${req.url}`,
  });
});

app.listen(port, () => {
  console.log(`Example app listening on port ${port}`);
});
