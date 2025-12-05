# MySQL Table Counter Dashboard

A modern, responsive web application to connect to MySQL 5.7 databases and display accurate table counts with a beautiful frontend interface.

## 🚀 Features

- **Real-time Database Connection**: Connect to MySQL 5.7 databases with secure authentication
- **Table Statistics**: View accurate row counts and table sizes for all tables
- **Modern UI**: Beautiful, responsive dashboard with glassmorphism design
- **Search & Filter**: Search tables by name and sort by various criteria
- **Statistics Overview**: Quick overview of total tables, rows, and database size
- **Auto-refresh**: Automatic data refresh every 5 minutes
- **Keyboard Shortcuts**: Quick access to common functions
- **Error Handling**: Comprehensive error handling with user-friendly messages

## 📋 Prerequisites

- Node.js (v14 or higher)
- MySQL 5.7 server
- npm or yarn package manager

## 🛠️ Installation

1. **Clone or download the project files**

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Configure environment variables**:
   ```bash
   cp env.example .env
   ```
   
   Edit the `.env` file with your MySQL connection details:
   ```env
   # MySQL Database Configuration
   DB_HOST=localhost
   DB_PORT=3306
   DB_USER=your_username
   DB_PASSWORD=your_password
   DB_NAME=your_database_name
   
   # Server Configuration
   PORT=3000
   ```

## 🚀 Usage

1. **Start the server**:
   ```bash
   npm start
   ```
   
   For development with auto-restart:
   ```bash
   npm run dev
   ```

2. **Open your browser** and navigate to:
   ```
   http://localhost:3000
   ```

3. **Configure database connection**:
   - Enter your MySQL host, port, username, and password
   - Select the database you want to analyze
   - Click "Connect"

4. **View table statistics**:
   - Select a database from the dropdown
   - View real-time table counts and sizes
   - Use search and sort functions to find specific tables

## 📊 API Endpoints

- `GET /api/health` - Check database connection status
- `GET /api/databases` - Get list of available databases
- `GET /api/tables` - Get tables from current database
- `GET /api/tables/:database` - Get tables from specific database

## 🎨 Features in Detail

### Database Connection
- Secure connection to MySQL 5.7
- Connection pooling for better performance
- Real-time connection status indicator

### Table Statistics
- **Row Counts**: Accurate row counts from `information_schema.TABLES`
- **Table Sizes**: Size in MB including data and indexes
- **Visual Indicators**: Color-coded row counts (small/medium/large)

### User Interface
- **Responsive Design**: Works on desktop, tablet, and mobile
- **Modern UI**: Glassmorphism design with smooth animations
- **Loading States**: Visual feedback during data loading
- **Error Handling**: User-friendly error messages

### Search & Filter
- **Real-time Search**: Filter tables by name as you type
- **Multiple Sort Options**:
  - Rows (High to Low / Low to High)
  - Name (A-Z / Z-A)
  - Size (High to Low / Low to High)

### Keyboard Shortcuts
- `Ctrl/Cmd + R` - Refresh data
- `Ctrl/Cmd + F` - Focus search input
- `Escape` - Close modals

## 🔧 Configuration

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `DB_HOST` | MySQL server host | `localhost` |
| `DB_PORT` | MySQL server port | `3306` |
| `DB_USER` | MySQL username | `root` |
| `DB_PASSWORD` | MySQL password | `` |
| `DB_NAME` | Default database | `information_schema` |
| `PORT` | Server port | `3000` |

### MySQL 5.7 Specific Configuration

The application is optimized for MySQL 5.7 with:
- Proper charset configuration (`utf8mb4`)
- Connection pooling
- Timeout settings
- Reconnection handling

## 📁 Project Structure

```
mysql-table-counter/
├── server.js              # Main server file
├── package.json           # Dependencies and scripts
├── env.example           # Environment variables template
├── README.md             # This file
├── public/               # Frontend files
│   ├── index.html        # Main HTML page
│   ├── styles.css        # CSS styles
│   └── script.js         # JavaScript functionality
└── 21tables.csv          # Sample table data
```

## 🐛 Troubleshooting

### Common Issues

1. **Connection Refused**
   - Check if MySQL server is running
   - Verify host and port settings
   - Ensure firewall allows connections

2. **Access Denied**
   - Verify username and password
   - Check user permissions in MySQL
   - Ensure user has access to `information_schema`

3. **No Tables Found**
   - Check if database exists
   - Verify user has SELECT privileges
   - Ensure database contains tables

### Debug Mode

Enable debug logging by setting the environment variable:
```bash
DEBUG=mysql:*
npm start
```

## 🔒 Security Considerations

- Store database credentials securely in environment variables
- Use dedicated database users with minimal required privileges
- Consider using SSL connections for production environments
- Regularly update dependencies for security patches

## 📈 Performance Tips

- The application uses connection pooling for better performance
- Table counts are retrieved from `information_schema` for speed
- Consider adding indexes on frequently queried columns
- Monitor database performance during large table scans

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License.

## 🆘 Support

If you encounter any issues or have questions:

1. Check the troubleshooting section above
2. Review the error messages in the browser console
3. Check the server logs for detailed error information
4. Ensure your MySQL server is properly configured

---

**Note**: This application is designed specifically for MySQL 5.7. For other MySQL versions, some modifications may be required. 