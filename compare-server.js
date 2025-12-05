const express = require('express');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = 3001;

// Serve static files
app.use(express.static('.'));

// Serve CSV files with proper headers
app.get('/csv/:filename', (req, res) => {
    const filename = req.params.filename;
    const filePath = path.join(__dirname, filename);
    
    if (fs.existsSync(filePath)) {
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.sendFile(filePath);
    } else {
        res.status(404).send('File not found');
    }
});

// Serve the comparison tool
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'compare.html'));
});

// Serve the crontab analyzer
app.get('/crontab', (req, res) => {
  res.sendFile(path.join(__dirname, 'crontab-analyzer.html'));
});

app.listen(PORT, () => {
    console.log(`🚀 CSV Comparison Server running on http://localhost:${PORT}`);
    console.log(`📊 Open your browser and go to: http://localhost:${PORT}`);
    console.log(`📁 Serving files from: ${__dirname}`);
}); 