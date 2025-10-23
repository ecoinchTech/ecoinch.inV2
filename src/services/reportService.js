const fs = require('fs').promises;
const path = require('path');
const PDFDocument = require('pdfkit');
const ExcelJS = require('exceljs');
const asyncHandler = require('express-async-handler');
const logger = require('../utils/logger');

// Create temp directory if it doesn't exist
const createTempDir = async () => {
  const tempDir = path.join(__dirname, '../temp');
  try {
    await fs.mkdir(tempDir, { recursive: true });
  } catch (error) {
    if (error.code !== 'EEXIST') {
      throw error;
    }
  }
};

// Generate PDF report
const generatePDFReport = asyncHandler(async (data, filename) => {
  await createTempDir();
  
  return new Promise((resolve, reject) => {
    try {
      // Create a document
      const doc = new PDFDocument();
      
      // Pipe its output somewhere
      const filePath = path.join(__dirname, '../temp', filename);
      const stream = fs.createWriteStream(filePath);
      doc.pipe(stream);
      
      // Add content to the document
      doc.fontSize(20).text(data.title, { align: 'center' });
      doc.moveDown();
      
      // Add metadata
      doc.fontSize(12).text(`Generated on: ${new Date().toLocaleDateString()}`, { align: 'right' });
      doc.moveDown();
      
      // Add sections
      data.sections.forEach(section => {
        doc.fontSize(16).text(section.title, { underline: true });
        doc.moveDown();
        
        if (section.type === 'text') {
          doc.fontSize(12).text(section.content);
        } else if (section.type === 'table') {
          // Add table
          const table = section.content;
          const tableTop = doc.y;
          const itemHeight = 30;
          const tableWidth = 500;
          const x = doc.page.margins.left;
          const y = tableTop;
          
          // Draw table headers
          doc.fontSize(10).font('Helvetica-Bold');
          table.headers.forEach((header, i) => {
            const cellWidth = tableWidth / table.headers.length;
            doc.text(header, x + i * cellWidth, y, { width: cellWidth, align: 'left' });
          });
          
          // Draw table rows
          doc.font('Helvetica');
          table.rows.forEach((row, i) => {
            const rowY = y + itemHeight * (i + 1);
            row.forEach((cell, j) => {
              const cellWidth = tableWidth / table.headers.length;
              doc.text(cell, x + j * cellWidth, rowY, { width: cellWidth, align: 'left' });
            });
          });
          
          // Draw table borders
          doc.rect(x, y, tableWidth, itemHeight * (table.rows.length + 1)).stroke();
          
          // Draw vertical lines
          for (let i = 1; i < table.headers.length; i++) {
            const lineX = x + (tableWidth / table.headers.length) * i;
            doc.moveTo(lineX, y).lineTo(lineX, y + itemHeight * (table.rows.length + 1)).stroke();
          }
          
          // Draw horizontal lines
          for (let i = 1; i <= table.rows.length + 1; i++) {
            const lineY = y + itemHeight * i;
            doc.moveTo(x, lineY).lineTo(x + tableWidth, lineY).stroke();
          }
          
          doc.moveDown(itemHeight * (table.rows.length + 2));
        } else if (section.type === 'list') {
          // Add list
          section.items.forEach(item => {
            doc.fontSize(12).text(`• ${item}`);
          });
        }
        
        doc.moveDown();
      });
      
      // Finalize PDF file
      doc.end();
      
      // Resolve with file path
      stream.on('finish', () => {
        resolve(filePath);
      });
      
      stream.on('error', (error) => {
        reject(error);
      });
    } catch (error) {
      logger.error('Error generating PDF report:', error);
      reject(error);
    }
  });
});

// Generate Excel report
const generateExcelReport = asyncHandler(async (data, filename) => {
  await createTempDir();
  
  try {
    // Create a new workbook
    const workbook = new ExcelJS.Workbook();
    
    // Add a worksheet
    const worksheet = workbook.addWorksheet(data.title);
    
    // Add headers
    if (data.headers) {
      worksheet.addRow(data.headers);
      
      // Style the header row
      const headerRow = worksheet.getRow(1);
      headerRow.font = { bold: true };
      headerRow.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFD3D3D3' },
      };
    }
    
    // Add data rows
    if (data.rows) {
      data.rows.forEach(row => {
        worksheet.addRow(row);
      });
    }
    
    // Auto-fit columns
    worksheet.columns.forEach(column => {
      if (column.header) {
        column.width = column.header.length < 12 ? 12 : column.header.length;
      }
    });
    
    // Save the workbook
    const filePath = path.join(__dirname, '../temp', filename);
    await workbook.xlsx.writeFile(filePath);
    
    return filePath;
  } catch (error) {
    logger.error('Error generating Excel report:', error);
    throw error;
  }
});

// Generate AMC contracts report
const generateAMCContractsReport = asyncHandler(async (contracts, format = 'pdf') => {
  const data = {
    title: 'AMC Contracts Report',
    sections: [
      {
        title: 'Summary',
        type: 'text',
        content: `Total Contracts: ${contracts.length}\nActive Contracts: ${contracts.filter(c => c.status === 'active').length}\nExpired Contracts: ${contracts.filter(c => c.status === 'expired').length}\nPending Renewal: ${contracts.filter(c => c.status === 'pending_renewal').length}`,
      },
      {
        title: 'Contracts',
        type: 'table',
        content: {
          headers: ['Title', 'Vendor', 'Building', 'Start Date', 'End Date', 'Status', 'Value'],
          rows: contracts.map(contract => [
            contract.title,
            contract.vendorId.name,
            contract.buildingId.name,
            contract.startDate.toLocaleDateString(),
            contract.endDate.toLocaleDateString(),
            contract.status,
            `₹${contract.value.toLocaleString()}`,
          ]),
        },
      },
    ],
  };
  
  const filename = `amc_contracts_report_${new Date().toISOString().split('T')[0]}.${format === 'pdf' ? 'pdf' : 'xlsx'}`;
  
  if (format === 'pdf') {
    return await generatePDFReport(data, filename);
  } else {
    const excelData = {
      title: 'AMC Contracts',
      headers: ['Title', 'Vendor', 'Building', 'Start Date', 'End Date', 'Status', 'Value'],
      rows: contracts.map(contract => [
        contract.title,
        contract.vendorId.name,
        contract.buildingId.name,
        contract.startDate.toLocaleDateString(),
        contract.endDate.toLocaleDateString(),
        contract.status,
        contract.value,
      ]),
    };
    
    return await generateExcelReport(excelData, filename);
  }
});

// Generate inventory report
const generateInventoryReport = asyncHandler(async (items, format = 'pdf') => {
  const data = {
    title: 'Inventory Report',
    sections: [
      {
        title: 'Summary',
        type: 'text',
        content: `Total Items: ${items.length}\nLow Stock Items: ${items.filter(i => i.quantity <= i.reorderPoint).length}\nTotal Value: ₹${items.reduce((sum, item) => sum + (item.quantity * (item.purchasePrice || 0)), 0).toLocaleString()}`,
      },
      {
        title: 'Items',
        type: 'table',
        content: {
          headers: ['Name', 'Category', 'Quantity', 'Reorder Point', 'Unit', 'Location', 'Purchase Price'],
          rows: items.map(item => [
            item.name,
            item.category,
            item.quantity,
            item.reorderPoint,
            item.unit,
            item.location || 'N/A',
            item.purchasePrice ? `₹${item.purchasePrice.toLocaleString()}` : 'N/A',
          ]),
        },
      },
    ],
  };
  
  const filename = `inventory_report_${new Date().toISOString().split('T')[0]}.${format === 'pdf' ? 'pdf' : 'xlsx'}`;
  
  if (format === 'pdf') {
    return await generatePDFReport(data, filename);
  } else {
    const excelData = {
      title: 'Inventory',
      headers: ['Name', 'Category', 'Quantity', 'Reorder Point', 'Unit', 'Location', 'Purchase Price'],
      rows: items.map(item => [
        item.name,
        item.category,
        item.quantity,
        item.reorderPoint,
        item.unit,
        item.location || 'N/A',
        item.purchasePrice || 0,
      ]),
    };
    
    return await generateExcelReport(excelData, filename);
  }
});

// Generate work orders report
const generateWorkOrdersReport = asyncHandler(async (workOrders, format = 'pdf') => {
  const data = {
    title: 'Work Orders Report',
    sections: [
      {
        title: 'Summary',
        type: 'text',
        content: `Total Work Orders: ${workOrders.length}\nOpen: ${workOrders.filter(w => w.status === 'open').length}\nIn Progress: ${workOrders.filter(w => w.status === 'in_progress').length}\nCompleted: ${workOrders.filter(w => w.status === 'completed').length}`,
      },
      {
        title: 'Work Orders',
        type: 'table',
        content: {
          headers: ['Title', 'Building', 'Assigned To', 'Priority', 'Status', 'Scheduled Date', 'Estimated Duration'],
          rows: workOrders.map(workOrder => [
            workOrder.title,
            workOrder.buildingId.name,
            workOrder.assignedTo ? workOrder.assignedTo.name : 'Unassigned',
            workOrder.priority,
            workOrder.status,
            workOrder.scheduledDate ? workOrder.scheduledDate.toLocaleDateString() : 'Not scheduled',
            workOrder.estimatedDuration ? `${workOrder.estimatedDuration} hours` : 'N/A',
          ]),
        },
      },
    ],
  };
  
  const filename = `work_orders_report_${new Date().toISOString().split('T')[0]}.${format === 'pdf' ? 'pdf' : 'xlsx'}`;
  
  if (format === 'pdf') {
    return await generatePDFReport(data, filename);
  } else {
    const excelData = {
      title: 'Work Orders',
      headers: ['Title', 'Building', 'Assigned To', 'Priority', 'Status', 'Scheduled Date', 'Estimated Duration'],
      rows: workOrders.map(workOrder => [
        workOrder.title,
        workOrder.buildingId.name,
        workOrder.assignedTo ? workOrder.assignedTo.name : 'Unassigned',
        workOrder.priority,
        workOrder.status,
        workOrder.scheduledDate,
        workOrder.estimatedDuration || 0,
      ]),
    };
    
    return await generateExcelReport(excelData, filename);
  }
});

module.exports = {
  generatePDFReport,
  generateExcelReport,
  generateAMCContractsReport,
  generateInventoryReport,
  generateWorkOrdersReport,
};