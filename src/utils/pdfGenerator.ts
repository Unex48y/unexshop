import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';

interface ShippingInfo {
  orderId: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  customerAddress: string;
  items: { productName: string; quantity: number; price: number }[];
  totalAmount: number;
  date: string;
}

export const generateShippingPDF = async (info: ShippingInfo) => {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  // Brutalist Design Style for PDF
  doc.setFillColor(0, 0, 0);
  doc.rect(0, 0, 210, 35, 'F');
  
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(24);
  doc.text('UNEX SHOP', 15, 20);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text('ELITE STREETWEAR & URBAN CULTURE', 15, 27);
  
  doc.setFontSize(10);
  doc.text('DISPATCH MANIFEST', 160, 23);

  doc.setTextColor(0, 0, 0);
  
  // Dispatch Info Section
  doc.setFontSize(10);
  doc.text('DISPATCH ID:', 15, 55);
  doc.setFont('helvetica', 'normal');
  doc.text(info.orderId, 45, 55);

  doc.setFont('helvetica', 'bold');
  doc.text('DATE:', 15, 62);
  doc.setFont('helvetica', 'normal');
  doc.text(info.date, 45, 62);

  // Divider
  doc.setLineWidth(0.5);
  doc.line(15, 68, 195, 68);

  // Dispatching To
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('DISPATCH TARGET:', 15, 80);
  
  doc.setFontSize(12);
  doc.text(info.customerName.toUpperCase(), 15, 90);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(info.customerAddress, 15, 97);
  doc.text(`PHONE: ${info.customerPhone}`, 15, 104);
  if (info.customerEmail) {
    doc.text(`EMAIL: ${info.customerEmail}`, 15, 111);
  }

  // Table Header
  doc.setFillColor(240, 240, 240);
  doc.rect(15, 120, 180, 10, 'F');
  doc.setFont('helvetica', 'bold');
  doc.text('ITEM', 20, 126.5);
  doc.text('QTY', 140, 126.5);
  doc.text('PRICE', 170, 126.5);

  // Items
  let y = 138;
  info.items.forEach((item) => {
    doc.setFont('helvetica', 'normal');
    doc.text(item.productName, 20, y);
    doc.text(item.quantity.toString(), 140, y);
    doc.text(`${item.price} DH`, 170, y);
    y += 10;
  });

  // Total
  doc.line(15, y, 195, y);
  y += 10;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('TOTAL AMOUNT:', 110, y);
  doc.text(`${info.totalAmount} DH`, 170, y);

  // QR Code
  try {
    const qrDataUrl = await QRCode.toDataURL(info.orderId, {
      margin: 1,
      width: 100,
      color: {
        dark: '#000000',
        light: '#ffffff',
      },
    });
    doc.addImage(qrDataUrl, 'PNG', 150, 45, 40, 40);
    doc.setFontSize(8);
    doc.text('SCAN TO VERIFY DISPATCH', 155, 88);
  } catch (err) {
    console.error('Failed to generate QR code', err);
  }

  // Footer
  doc.setFontSize(8);
  doc.setTextColor(150, 150, 150);
  doc.text('Elite Streetwear. Wear the culture at UNEX SHOP.', 105, 285, { align: 'center' });

  doc.save(`shipping_${info.orderId}.pdf`);
};
