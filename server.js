const express = require('express');
const mysql = require('mysql2/promise');
const cors = require('cors');
const path = require('path');
const fs = require('fs').promises;
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// MySQL Connection Configuration
const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'information_schema',
  // MySQL 5.7 specific configuration
  charset: 'utf8mb4',
  timezone: '+00:00'
};

// Create MySQL connection pool
let pool;
let demoMode = false;

// Demo data from CSV files
let demoData = {
  '21tables': [],
  '22tables': []
};

// Load demo data from CSV files
async function loadDemoData() {
  try {
    const csv21 = await fs.readFile('21tables.csv', 'utf8');
    const csv22 = await fs.readFile('22tables.csv', 'utf8');
    
    demoData['21tables'] = parseCSV(csv21);
    demoData['22tables'] = parseCSV(csv22);
    
    console.log('✅ Demo data loaded successfully');
  } catch (error) {
    console.error('❌ Error loading demo data:', error);
  }
}

// Parse CSV data
function parseCSV(csvContent) {
  const lines = csvContent.trim().split('\n');
  const headers = lines[0].split(',');
  
  return lines.slice(1).map(line => {
    const values = line.split(',');
    const row = {};
    headers.forEach((header, index) => {
      row[header.trim()] = values[index] ? values[index].trim() : '';
    });
    
    // Convert table_rows to number and add size_mb
    const tableRows = parseInt(row.table_rows) || 0;
    return {
      table_name: row.table_name,
      table_rows: tableRows,
      size_mb: Math.round((tableRows * 0.001) + Math.random() * 10) // Estimate size
    };
  });
}

async function createConnection() {
  try {
    pool = mysql.createPool(dbConfig);
    console.log('✅ MySQL connection pool created successfully');
    return pool;
  } catch (error) {
    console.error('❌ Error creating MySQL connection pool:', error);
    throw error;
  }
}

// Test database connection
async function testConnection() {
  try {
    const connection = await pool.getConnection();
    const [rows] = await connection.execute('SELECT VERSION() as version');
    console.log(`✅ Connected to MySQL ${rows[0].version}`);
    connection.release();
    demoMode = false;
    return true;
  } catch (error) {
    console.error('❌ Database connection test failed:', error);
    console.log('🔄 Switching to demo mode with CSV data');
    demoMode = true;
    await loadDemoData();
    return false;
  }
}

// Get all tables with their row counts
async function getTableCounts(databaseName = null) {
  if (demoMode) {
    // Return demo data
    const dbName = databaseName || '21tables';
    return demoData[dbName] || [];
  }
  
  try {
    const connection = await pool.getConnection();
    
    let query, params;
    
    if (databaseName) {
      // Get tables from specific database
      query = `
        SELECT 
          TABLE_NAME as table_name,
          TABLE_ROWS as table_rows,
          ROUND(((DATA_LENGTH + INDEX_LENGTH) / 1024 / 1024), 2) AS size_mb
        FROM information_schema.TABLES 
        WHERE TABLE_SCHEMA = ?
        ORDER BY TABLE_ROWS DESC
      `;
      params = [databaseName];
    } else {
      // Get tables from current database
      query = `
        SELECT 
          TABLE_NAME as table_name,
          TABLE_ROWS as table_rows,
          ROUND(((DATA_LENGTH + INDEX_LENGTH) / 1024 / 1024), 2) AS size_mb
        FROM information_schema.TABLES 
        WHERE TABLE_SCHEMA = DATABASE()
        ORDER BY TABLE_ROWS DESC
      `;
      params = [];
    }
    
    const [rows] = await connection.execute(query, params);
    
    // Get exact row counts for each table
    const tablesWithExactCounts = [];
    
    for (const row of rows) {
      try {
        // Get exact count for each table
        const countQuery = `SELECT COUNT(*) as exact_count FROM \`${row.table_name}\``;
        const [countResult] = await connection.execute(countQuery);
        const exactCount = countResult[0].exact_count;
        
        tablesWithExactCounts.push({
          table_name: row.table_name,
          table_rows: exactCount,
          size_mb: row.size_mb || 0
        });
      } catch (countError) {
        console.warn(`⚠️ Could not get exact count for table ${row.table_name}:`, countError.message);
        // Fall back to estimated count
        tablesWithExactCounts.push({
          table_name: row.table_name,
          table_rows: row.table_rows || 0,
          size_mb: row.size_mb || 0
        });
      }
    }
    
    connection.release();
    
    // Sort by exact counts
    return tablesWithExactCounts.sort((a, b) => (b.table_rows || 0) - (a.table_rows || 0));
  } catch (error) {
    console.error('❌ Error getting table counts:', error);
    throw error;
  }
}

// Get list of all databases
async function getDatabases() {
  if (demoMode) {
    // Return demo databases
    return Object.keys(demoData);
  }
  
  try {
    const connection = await pool.getConnection();
    const [rows] = await connection.execute('SHOW DATABASES');
    connection.release();
    
    return rows.map(row => row.Database).filter(db => 
      !['information_schema', 'performance_schema', 'mysql', 'sys'].includes(db)
    );
  } catch (error) {
    console.error('❌ Error getting databases:', error);
    throw error;
  }
}

// API Routes
app.get('/api/health', async (req, res) => {
  try {
    if (demoMode) {
      res.json({ 
        status: 'demo',
        message: 'Running in demo mode with CSV data',
        timestamp: new Date().toISOString()
      });
    } else {
      const isConnected = await testConnection();
      res.json({ 
        status: isConnected ? 'connected' : 'disconnected',
        timestamp: new Date().toISOString()
      });
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/databases', async (req, res) => {
  try {
    const databases = await getDatabases();
    res.json(databases);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/tables', async (req, res) => {
  try {
    const { database } = req.query;
    const tables = await getTableCounts(database);
    res.json(tables);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/tables/:database', async (req, res) => {
  try {
    const { database } = req.params;
    const tables = await getTableCounts(database);
    res.json(tables);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Export tables to CSV endpoint
app.get('/api/export/:database', async (req, res) => {
  try {
    const { database } = req.params;
    const tables = await getTableCounts(database);
    
    // Create CSV content
    const headers = ['Table Name', 'Row Count', 'Size (MB)', 'Database'];
    const csvContent = [
      headers.join(','),
      ...tables.map(table => [
        `"${table.table_name}"`,
        table.table_rows || 0,
        table.size_mb || 0,
        `"${database}"`
      ].join(','))
    ].join('\n');
    
    // Set response headers for CSV download
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="mysql_tables_${database}_${new Date().toISOString().split('T')[0]}.csv"`);
    
    res.send(csvContent);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Serve the main HTML page
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Initialize and start server
async function startServer() {
  try {
    await createConnection();
    const isConnected = await testConnection();
    
    app.listen(PORT, () => {
      console.log(`🚀 Server running on http://localhost:${PORT}`);
      console.log(`📊 MySQL Table Counter Dashboard`);
      if (demoMode) {
        console.log(`🎭 Running in DEMO MODE with CSV data`);
        console.log(`📁 Available demo databases: ${Object.keys(demoData).join(', ')}`);
      }
      console.log(`🔗 API endpoints:`);
      console.log(`   - GET /api/health - Check database connection`);
      console.log(`   - GET /api/databases - Get list of databases`);
      console.log(`   - GET /api/tables - Get tables from current database`);
      console.log(`   - GET /api/tables/:database - Get tables from specific database`);
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
}

// Handle graceful shutdown
process.on('SIGINT', async () => {
  console.log('\n🛑 Shutting down server...');
  if (pool) {
    await pool.end();
  }
  process.exit(0);
});

startServer(); 