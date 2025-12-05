// Global variables
let currentTables = [];
let currentDatabase = '';

// DOM elements
const connectionStatus = document.getElementById('connectionStatus');
const configPanel = document.getElementById('configPanel');
const databaseSelect = document.getElementById('databaseSelect');
const loadingOverlay = document.getElementById('loadingOverlay');
const errorModal = document.getElementById('errorModal');
const errorMessage = document.getElementById('errorMessage');

// Statistics elements
const totalTablesEl = document.getElementById('totalTables');
const totalRowsEl = document.getElementById('totalRows');
const totalSizeEl = document.getElementById('totalSize');
const lastUpdatedEl = document.getElementById('lastUpdated');

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    console.log('🚀 MySQL Table Counter Dashboard initialized');
    checkConnection();
});

// Check database connection status
async function checkConnection() {
    try {
        showLoading();
        const response = await fetch('/api/health');
        const data = await response.json();
        
        if (data.status === 'connected') {
            updateConnectionStatus(true);
            await loadDatabases();
        } else if (data.status === 'demo') {
            updateConnectionStatus(false, true);
            await loadDatabases();
            // Hide config panel in demo mode
            configPanel.style.display = 'none';
        } else {
            updateConnectionStatus(false);
        }
    } catch (error) {
        console.error('Connection check failed:', error);
        updateConnectionStatus(false);
    } finally {
        hideLoading();
    }
}

// Update connection status display
function updateConnectionStatus(connected, demoMode = false) {
    const statusEl = connectionStatus;
    const icon = statusEl.querySelector('i');
    const text = statusEl.querySelector('span');
    
    if (demoMode) {
        statusEl.className = 'connection-status connected';
        icon.style.color = '#9f7aea';
        text.textContent = 'Demo Mode';
    } else if (connected) {
        statusEl.className = 'connection-status connected';
        icon.style.color = '#48bb78';
        text.textContent = 'Connected';
    } else {
        statusEl.className = 'connection-status disconnected';
        icon.style.color = '#f56565';
        text.textContent = 'Disconnected';
    }
}

// Connect to database using form configuration
async function connectDatabase() {
    const host = document.getElementById('dbHost').value;
    const port = document.getElementById('dbPort').value;
    const user = document.getElementById('dbUser').value;
    const password = document.getElementById('dbPassword').value;
    const database = document.getElementById('dbName').value;
    
    if (!host || !user) {
        showError('Please provide host and username');
        return;
    }
    
    try {
        showLoading();
        
        // In a real application, you would send these credentials to the server
        // For this demo, we'll assume the server is already configured
        console.log('Connecting to database...', { host, port, user, database });
        
        // Simulate connection (replace with actual API call)
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        updateConnectionStatus(true);
        await loadDatabases();
        
        // Hide config panel after successful connection
        configPanel.style.display = 'none';
        
    } catch (error) {
        console.error('Connection failed:', error);
        showError('Failed to connect to database: ' + error.message);
    } finally {
        hideLoading();
    }
}

// Load available databases
async function loadDatabases() {
    try {
        const response = await fetch('/api/databases');
        const databases = await response.json();
        
        // Populate database selectors
        populateDatabaseSelect(databaseSelect, databases);
        populateDatabaseSelect(document.getElementById('dbName'), databases);
        
    } catch (error) {
        console.error('Failed to load databases:', error);
        showError('Failed to load databases: ' + error.message);
    }
}

// Populate database select element
function populateDatabaseSelect(selectElement, databases) {
    // Clear existing options except the first one
    while (selectElement.children.length > 1) {
        selectElement.removeChild(selectElement.lastChild);
    }
    
    // Add database options
    databases.forEach(db => {
        const option = document.createElement('option');
        option.value = db;
        option.textContent = db;
        selectElement.appendChild(option);
    });
}

// Load tables for selected database
async function loadTables() {
    const selectedDatabase = databaseSelect.value;
    
    if (!selectedDatabase) {
        clearTableData();
        return;
    }
    
    try {
        showLoading();
        currentDatabase = selectedDatabase;
        
        const response = await fetch(`/api/tables/${selectedDatabase}`);
        const tables = await response.json();
        
        currentTables = tables;
        displayTables(tables);
        updateStatistics(tables);
        
    } catch (error) {
        console.error('Failed to load tables:', error);
        showError('Failed to load tables: ' + error.message);
    } finally {
        hideLoading();
    }
}

// Display tables in the table
function displayTables(tables) {
    const tableBody = document.getElementById('tableBody');
    
    if (tables.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="4" class="no-data">No tables found in this database.</td></tr>';
        return;
    }
    
    tableBody.innerHTML = tables.map(table => `
        <tr>
            <td><strong>${table.table_name}</strong></td>
            <td class="row-count ${getRowCountClass(table.table_rows)}">${formatNumber(table.table_rows)}</td>
            <td class="size-mb">${table.size_mb} MB</td>
            <td>
                <button class="btn btn-secondary" onclick="viewTableDetails('${table.table_name}')" style="padding: 6px 12px; font-size: 0.8rem;">
                    <i class="fas fa-eye"></i> Details
                </button>
            </td>
        </tr>
    `).join('');
}

// Get CSS class for row count styling
function getRowCountClass(rowCount) {
    if (rowCount >= 1000000) return 'large';
    if (rowCount >= 100000) return 'medium';
    return 'small';
}

// Format number with commas
function formatNumber(num) {
    if (num === null || num === undefined) return '0';
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

// Update statistics cards
function updateStatistics(tables) {
    const totalTables = tables.length;
    const totalRows = tables.reduce((sum, table) => sum + (table.table_rows || 0), 0);
    const totalSize = tables.reduce((sum, table) => sum + (parseFloat(table.size_mb) || 0), 0);
    
    totalTablesEl.textContent = formatNumber(totalTables);
    totalRowsEl.textContent = formatNumber(totalRows);
    totalSizeEl.textContent = (totalSize || 0).toFixed(2) + ' MB';
    lastUpdatedEl.textContent = new Date().toLocaleTimeString();
}

// Clear table data
function clearTableData() {
    currentTables = [];
    const tableBody = document.getElementById('tableBody');
    tableBody.innerHTML = '<tr><td colspan="4" class="no-data">No tables found. Please connect to a database.</td></tr>';
    
    // Reset statistics
    totalTablesEl.textContent = '0';
    totalRowsEl.textContent = '0';
    totalSizeEl.textContent = '0 MB';
    lastUpdatedEl.textContent = '-';
}

// Filter tables based on search input
function filterTables() {
    const searchTerm = document.getElementById('searchInput').value.toLowerCase();
    const filteredTables = currentTables.filter(table => 
        table.table_name.toLowerCase().includes(searchTerm)
    );
    displayTables(filteredTables);
}

// Sort tables based on selected criteria
function sortTables() {
    const sortCriteria = document.getElementById('sortSelect').value;
    const sortedTables = [...currentTables];
    
    switch (sortCriteria) {
        case 'rows-desc':
            sortedTables.sort((a, b) => (b.table_rows || 0) - (a.table_rows || 0));
            break;
        case 'rows-asc':
            sortedTables.sort((a, b) => (a.table_rows || 0) - (b.table_rows || 0));
            break;
        case 'name-asc':
            sortedTables.sort((a, b) => a.table_name.localeCompare(b.table_name));
            break;
        case 'name-desc':
            sortedTables.sort((a, b) => b.table_name.localeCompare(a.table_name));
            break;
        case 'size-desc':
            sortedTables.sort((a, b) => (parseFloat(b.size_mb) || 0) - (parseFloat(a.size_mb) || 0));
            break;
        case 'size-asc':
            sortedTables.sort((a, b) => (parseFloat(a.size_mb) || 0) - (parseFloat(b.size_mb) || 0));
            break;
    }
    
    displayTables(sortedTables);
}

// Refresh data
async function refreshData() {
    if (currentDatabase) {
        await loadTables();
    } else {
        await loadDatabases();
    }
}

// View table details (placeholder function)
function viewTableDetails(tableName) {
    alert(`Table Details for: ${tableName}\n\nThis feature would show detailed information about the table structure, indexes, and other metadata.`);
}

// Show loading overlay
function showLoading() {
    loadingOverlay.classList.add('show');
}

// Hide loading overlay
function hideLoading() {
    loadingOverlay.classList.remove('show');
}

// Show error modal
function showError(message) {
    errorMessage.textContent = message;
    errorModal.classList.add('show');
}

// Close modal
function closeModal() {
    errorModal.classList.remove('show');
}

// Close modal when clicking outside
errorModal.addEventListener('click', function(e) {
    if (e.target === errorModal) {
        closeModal();
    }
});

// Keyboard shortcuts
document.addEventListener('keydown', function(e) {
    // Ctrl/Cmd + R to refresh
    if ((e.ctrlKey || e.metaKey) && e.key === 'r') {
        e.preventDefault();
        refreshData();
    }
    
    // Escape to close modal
    if (e.key === 'Escape') {
        closeModal();
    }
    
    // Ctrl/Cmd + F to focus search
    if ((e.ctrlKey || e.metaKey) && e.key === 'f') {
        e.preventDefault();
        document.getElementById('searchInput').focus();
    }
});

// Auto-refresh every 5 minutes
setInterval(() => {
    if (currentDatabase) {
        refreshData();
    }
}, 5 * 60 * 1000);

// Export to CSV function
function exportToCSV() {
    if (currentTables.length === 0) {
        showError('No data to export. Please load tables first.');
        return;
    }
    
    try {
        // Get current filtered/sorted data
        const searchTerm = document.getElementById('searchInput').value.toLowerCase();
        const filteredTables = currentTables.filter(table => 
            table.table_name.toLowerCase().includes(searchTerm)
        );
        
        if (filteredTables.length === 0) {
            showError('No tables match your search criteria.');
            return;
        }
        
        // Create CSV content
        const headers = ['Table Name', 'Row Count', 'Size (MB)', 'Database'];
        const csvContent = [
            headers.join(','),
            ...filteredTables.map(table => [
                `"${table.table_name}"`,
                table.table_rows || 0,
                table.size_mb || 0,
                `"${currentDatabase}"`
            ].join(','))
        ].join('\n');
        
        // Create and download file
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        
        link.setAttribute('href', url);
        link.setAttribute('download', `mysql_tables_${currentDatabase}_${new Date().toISOString().split('T')[0]}.csv`);
        link.style.visibility = 'hidden';
        
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        // Show success message
        showSuccessMessage(`Exported ${filteredTables.length} tables to CSV`);
        
    } catch (error) {
        console.error('Export failed:', error);
        showError('Failed to export CSV: ' + error.message);
    }
}

// Show success message
function showSuccessMessage(message) {
    const successModal = document.createElement('div');
    successModal.className = 'modal show';
    successModal.innerHTML = `
        <div class="modal-content">
            <div class="modal-header">
                <h3><i class="fas fa-check-circle"></i> Success</h3>
                <button class="close-btn" onclick="this.closest('.modal').remove()">&times;</button>
            </div>
            <div class="modal-body">
                <p>${message}</p>
            </div>
            <div class="modal-footer">
                <button class="btn btn-primary" onclick="this.closest('.modal').remove()">OK</button>
            </div>
        </div>
    `;
    document.body.appendChild(successModal);
    
    // Auto-remove after 3 seconds
    setTimeout(() => {
        if (successModal.parentNode) {
            successModal.remove();
        }
    }, 3000);
}

// Export functions for global access
window.connectDatabase = connectDatabase;
window.loadTables = loadTables;
window.refreshData = refreshData;
window.filterTables = filterTables;
window.sortTables = sortTables;
window.viewTableDetails = viewTableDetails;
window.closeModal = closeModal;
window.exportToCSV = exportToCSV; 