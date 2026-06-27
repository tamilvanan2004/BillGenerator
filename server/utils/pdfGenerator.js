const PDFDocument = require('pdfkit');

function generateInvoicePDF(bill, company, stream) {
  const doc = new PDFDocument({ size: 'A4', margin: 50 });

  // Pipe to response/stream
  doc.pipe(stream);

  // Helper colors
  const primaryColor = '#1e1b4b'; // Deep navy
  const secondaryColor = '#4f46e5'; // Indigo
  const textColor = '#374151'; // Slate gray
  const lightGray = '#f3f4f6';
  const borderGray = '#e5e7eb';

  // --- Header Section ---
  let headerY = 50;

  // Draw Logo if exists
  let logoDrawn = false;
  if (company && company.logo_base64) {
    try {
      const base64Data = company.logo_base64.replace(/^data:image\/\w+;base64,/, "");
      const logoBuffer = Buffer.from(base64Data, 'base64');
      doc.image(logoBuffer, 50, headerY, { width: 80 });
      logoDrawn = true;
    } catch (e) {
      console.error('Failed to draw logo in PDF:', e);
    }
  }

  // Company details
  const compX = logoDrawn ? 150 : 50;
  doc.fillColor(primaryColor)
     .font('Helvetica-Bold')
     .fontSize(20)
     .text(company ? company.name : 'Company Name', compX, headerY);

  doc.fillColor(textColor)
     .font('Helvetica')
     .fontSize(9);

  let compDetails = '';
  if (company) {
    const addr = [company.address, company.city, company.state, company.zip, company.country]
      .filter(Boolean).join(', ');
    compDetails += `${addr}\n`;
    if (company.phone) compDetails += `Phone: ${company.phone}  |  `;
    if (company.email) compDetails += `Email: ${company.email}\n`;
  } else {
    compDetails += 'Company address and details go here.\nUpdate company profile in settings.';
  }

  doc.text(compDetails.trim(), compX, headerY + 25, { width: 280, lineGap: 3 });

  // Invoice Meta on Right Side
  const metaX = 400;
  doc.fillColor(primaryColor)
     .font('Helvetica-Bold')
     .fontSize(22)
     .text('INVOICE', metaX, headerY, { align: 'right' });

  doc.fillColor(textColor)
     .font('Helvetica-Bold')
     .fontSize(9)
     .text(`Invoice No:`, metaX, headerY + 30, { align: 'left' })
     .font('Helvetica')
     .text(bill.bill_number, metaX + 80, headerY + 30, { align: 'right' });

  doc.font('Helvetica-Bold')
     .text(`Date:`, metaX, headerY + 45, { align: 'left' })
     .font('Helvetica')
     .text(bill.bill_date, metaX + 80, headerY + 45, { align: 'right' });

  if (bill.due_date) {
    doc.font('Helvetica-Bold')
       .text(`Due Date:`, metaX, headerY + 60, { align: 'left' })
       .font('Helvetica')
       .text(bill.due_date, metaX + 80, headerY + 60, { align: 'right' });
  }

  // Divider line
  doc.strokeColor(borderGray)
     .lineWidth(1)
     .moveTo(50, 150)
     .lineTo(545, 150)
     .stroke();

  // --- Bill To Section ---
  const billToY = 165;
  doc.fillColor(secondaryColor)
     .font('Helvetica-Bold')
     .fontSize(10)
     .text('BILL TO', 50, billToY);

  doc.fillColor(primaryColor)
     .font('Helvetica-Bold')
     .fontSize(12)
     .text(bill.customer_name, 50, billToY + 15);

  doc.fillColor(textColor)
     .font('Helvetica')
     .fontSize(9);

  let custDetails = '';
  if (bill.customer_address) custDetails += `${bill.customer_address}\n`;
  if (bill.customer_phone) custDetails += `Phone: ${bill.customer_phone}  |  `;
  if (bill.customer_email) custDetails += `Email: ${bill.customer_email}\n`;

  doc.text(custDetails.trim(), 50, billToY + 32, { width: 300, lineGap: 3 });

  // --- Items Table ---
  const tableTop = 250;
  doc.fillColor(primaryColor)
     .font('Helvetica-Bold')
     .fontSize(9);

  // Table Header Background
  doc.rect(50, tableTop, 495, 20).fill(lightGray);

  // Table Headers Text
  doc.fillColor(primaryColor);
  doc.text('#', 60, tableTop + 6, { width: 20 });
  doc.text('Description', 90, tableTop + 6, { width: 230 });
  doc.text('Qty', 330, tableTop + 6, { width: 40, align: 'right' });
  doc.text('Unit Price', 380, tableTop + 6, { width: 70, align: 'right' });
  doc.text('Amount', 460, tableTop + 6, { width: 75, align: 'right' });

  // Items rows
  let currentY = tableTop + 20;
  doc.font('Helvetica').fontSize(9).fillColor(textColor);

  if (bill.items && bill.items.length > 0) {
    bill.items.forEach((item, index) => {
      // Row background zebra striping
      if (index % 2 === 1) {
        doc.rect(50, currentY, 495, 20).fill('#f9fafb');
      }

      doc.fillColor(textColor);
      doc.text(String(index + 1), 60, currentY + 6, { width: 20 });
      doc.text(item.description, 90, currentY + 6, { width: 230 });
      doc.text(String(item.quantity), 330, currentY + 6, { width: 40, align: 'right' });
      doc.text(item.unit_price.toFixed(2), 380, currentY + 6, { width: 70, align: 'right' });
      doc.text(item.amount.toFixed(2), 460, currentY + 6, { width: 75, align: 'right' });

      // Draw thin bottom border for row
      doc.strokeColor(borderGray)
         .lineWidth(0.5)
         .moveTo(50, currentY + 20)
         .lineTo(545, currentY + 20)
         .stroke();

      currentY += 20;
    });
  }

  // --- Total Summary Section ---
  const currencySymbol = company && company.currency === 'USD' ? '$' : 'Rs.';
  const summaryTop = currentY + 15;

  doc.font('Helvetica').fontSize(9).fillColor(textColor);

  doc.text('Subtotal:', 350, summaryTop, { width: 100, align: 'right' });
  doc.text(`${currencySymbol} ${bill.subtotal.toFixed(2)}`, 460, summaryTop, { width: 75, align: 'right' });

  let nextY = summaryTop + 15;
  if (bill.discount > 0) {
    doc.text('Discount:', 350, nextY, { width: 100, align: 'right' });
    doc.text(`-${currencySymbol} ${bill.discount.toFixed(2)}`, 460, nextY, { width: 75, align: 'right' });
    nextY += 15;
  }

  if (bill.advance > 0) {
    doc.text('Advance Paid:', 350, nextY, { width: 100, align: 'right' });
    doc.text(`-${currencySymbol} ${bill.advance.toFixed(2)}`, 460, nextY, { width: 75, align: 'right' });
    nextY += 15;
  }

  // Draw double line before total
  doc.strokeColor(primaryColor)
     .lineWidth(1)
     .moveTo(350, nextY + 2)
     .lineTo(545, nextY + 2)
     .stroke();

  doc.font('Helvetica-Bold')
     .fontSize(11)
     .fillColor(primaryColor)
     .text('Total Due:', 350, nextY + 8, { width: 100, align: 'right' })
     .text(`${currencySymbol} ${bill.total.toFixed(2)}`, 460, nextY + 8, { width: 75, align: 'right' });

  // --- Notes & footer Section ---
  const notesTop = Math.max(nextY + 40, currentY + 40);
  if (bill.notes) {
    doc.fillColor(secondaryColor)
       .font('Helvetica-Bold')
       .fontSize(9)
       .text('Notes / Instructions', 50, notesTop);

    doc.fillColor(textColor)
       .font('Helvetica')
       .fontSize(8)
       .text(bill.notes, 50, notesTop + 15, { width: 280, lineGap: 2 });
  }

  // Footer text
  doc.fillColor('#9ca3af')
     .font('Helvetica-Oblique')
     .fontSize(8)
     .text('Thank you for your business!', 50, 750, { align: 'center', width: 495 });

  doc.end();
}

module.exports = { generateInvoicePDF };
