const express = require('express');
const mysql = require('mysql2');
const jwt = require('jsonwebtoken');
const cors = require("cors");

const app = express();
const port = 3000;

app.use(cors());
app.use(express.json());

const db = mysql.createConnection({
    host: 'localhost',       // Your database host
    user: 'root',            // Your MySQL username
    password: '2005', // Your MySQL password
    database: 'instagram',
});

db.connect((err) => {
    if (err) {
        console.error('Database connection failed: ' + err.stack);
        return;
    }
    console.log('Connected to MySQL database.');
});

app.get('/', (req, res) => {
    res.send('Hello World!');
});

app.post('/signup', async (req, res) => {
    const { name, password } = req.body;
    console.log(name, password);

    if (!name || !password) {
        return res.status(400).json({ error: 'Username and password are required' });
    }

    const sql = 'INSERT INTO users (username, password) VALUES (?, ?)';
    // const [result] = await db.execute(sql, [name, password]);
    // console.log(result)
    db.execute(sql, [name, password], (err, result) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }

        // console.log(result);

        return res.status(201).json({
            message: 'User registered successfully',
            userId: result.insertId
        });
    });
})

app.post('/login', async (req, res) => {
    const { name, password } = req.body;
    console.log(name, password);

    if (!name || !password) {
        return res.status(400).json({ error: 'Username and password are required' });
    }

    const sql = 'SELECT password from users where username = ?';
    db.execute(sql, [name], (err, result) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }

        if (result.length === 0) {
            return res.status(404).json({
                message: 'User not found'
            });
        }
        if (result[0].password !== password) {
            return res.status(401).json({
                message: 'Incorrect password'
            });
        }
        const token = jwt.sign(
            { username: name },   // payload
            'your_secret_key',    // secret key
            { expiresIn: '1h' }
        );
        return res.status(200).json({
            message: 'Login successful',
            token
        });
    });
})

app.get('/profile/:name', async (req, res)=>{
    const { name } = req.params;
    if (!name) {
        return res.status(400).json({ error: 'Username is required' });
    }

    const sql = 'SELECT * from users where username = ?';
    db.execute(sql, [name], (err, result) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }

        if (result.length === 0) {
            return res.status(404).json({
                message: 'User not found'
            });
        }
        return res.status(200).json({
            message: 'User Found',
            data: result[0]
        });
    });

})

app.put('/profile/:name', (req, res) => {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
        return res.status(401).json({
            message: 'Token required'
        });
    }

    const token = authHeader.split(' ')[1];

    jwt.verify(token, 'your_secret_key', (err, decoded) => {
        if (err) {
            return res.status(401).json({
                message: 'Invalid token'
            });
        }

        const { username, password } = req.body;

        const sql = `
            UPDATE users
            SET username = ?, password = ?
            WHERE username = ?
        `;

        db.execute(sql, [username, password, decoded.username], (err) => {
            if (err) {
                return res.status(500).json({
                    error: err.message
                });
            }

            return res.status(200).json({
                message: 'Profile updated successfully'
            });
        });
    });
});

app.listen(port, () => {
    console.log(`Example app listening on port ${port}`);
});