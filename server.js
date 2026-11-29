const express = require('express');
const cors = require('cors');
const db=require('./db');
const XLSX=require('xlsx');
const app = express();

app.use(cors());
app.use(express.json());

app.get('/', (req, res) => {
    res.send('My Personal Portfolio Backend is Working!');
});
app.get('/test-db', async (req, res) => {
    try {
        const result = await db.query(
            "INSERT INTO contact_message(name, email, message) VALUES($1, $2, $3) RETURNING *",
            ['Database Test', 'dbtest@example.com', 'Direct database insert test']
        );

        console.log("TEST INSERT SUCCESS:", result.rows);
        res.send('INSERT SUCCESS! Check Aiven.');
    } catch (err) {
        console.error("TEST INSERT ERROR:", err);
        res.status(500).send('INSERT FAILED! Check Render Logs.');
    }
});

app.post('/contact', async (req, res) => {
    console.log("Contact form request received!");
    try {
        const { name, email, message } = req.body || {};
        console.log("Starting database insert....");
        console.log("Calling PostgreSQL....");
        console.log("DATABASE_URL exists:",!! process.env.DATABASE_URL);


        if (!name || !email || !message) {
            return res.status(400).json({
                success: false,
                message: 'Name, email and message are required.'
            });
        }

        const cleanName = String(name).trim();
        const cleanEmail = String(email).trim();
        const cleanMessage = String(message).trim();

        if (!cleanName || !cleanEmail || !cleanMessage) {
            return res.status(400).json({
                success: false,
                message: 'All fields must contain valid text.'
            });
        }

        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailPattern.test(cleanEmail)) {
            return res.status(400).json({
                success: false,
                message: 'Please enter a valid email address.'
            });
        }

        const result = await db.query(
            'INSERT INTO contact_message (name, email, message) VALUES ($1, $2, $3)RETURNING id',
            [cleanName, cleanEmail, cleanMessage]
        );
        console.log("Database insert successful.Rows inserted:",result.rowCount);

        return res.status(201).json({
            success: true,
            message: 'Message received and saved!'
        });

    } catch (error) {
        console.error('Contact route error:', error);

        return res.status(500).json({
            success: false,
            message: 'Unable to save your message.'
        });
    }
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
app.get('/export-excel', async (req, res) => {
    try {
        const result = await db.query(
            'SELECT name, email, message FROM contact_message ORDER BY id'
        );

        const worksheet = XLSX.utils.json_to_sheet(result.rows);

        const workbook = XLSX.utils.book_new();

        XLSX.utils.book_append_sheet(
            workbook,
            worksheet,
            'Contacts'
        );

        const excelBuffer = XLSX.write(workbook, {
            bookType: 'xlsx',
            type: 'buffer'
        });

        res.setHeader(
            'Content-Disposition',
            'attachment; filename="contacts.xlsx"'
        );

        res.setHeader(
            'Content-Type',
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        );

        res.send(excelBuffer);

    } catch (error) {
        console.error('EXCEL EXPORT ERROR:', error);
        res.status(500).send('Excel export failed');
    }
});
app.get('/test-db', async (req, res) => {
  try {
    const result = await db.query('SELECT NOW()');
    res.json({
      message: 'Database connected successfully!',
      time: result.rows[0]
    });
  } catch (err) {
    res.status(500).json({
      message: 'Database connection failed',
      error: err.message
    });
  }
});
