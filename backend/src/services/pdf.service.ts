import PDFDocument from 'pdfkit';
import { IBooking } from '../models/Booking.model.js';
import { format } from 'date-fns';

export class PdfService {
  /**
   * Generate official A4 PDF Payment Receipt for a booking
   */
  public static async generatePaymentReceipt(booking: IBooking): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({ margin: 40, size: 'A4' });
      const buffers: Buffer[] = [];

      doc.on('data', buffers.push.bind(buffers));
      doc.on('end', () => resolve(Buffer.concat(buffers)));
      doc.on('error', reject);

      // 1. Header & Brand
      doc.fillColor('#D4AF37').fontSize(22).font('Helvetica-Bold').text('WEDDING FILMOGRAPHY', 40, 40);
      doc.fillColor('#71717A').fontSize(10).font('Helvetica').text('Dhaka, Bangladesh | bookings@weddingfilmography.com', 40, 68);
      doc.text('+880 1711 002233 | www.weddingfilmography.com', 40, 82);

      // Receipt Label & Order ID
      doc.fillColor('#0D0D0D').fontSize(16).font('Helvetica-Bold').text('OFFICIAL PAYMENT RECEIPT', 350, 40, { align: 'right' });
      doc.fillColor('#D4AF37').fontSize(12).text(booking.order_id || 'PENDING APPROVAL', 350, 60, { align: 'right' });
      doc.fillColor('#71717A').fontSize(9).font('Helvetica').text(`Date: ${format(new Date(), 'dd MMM yyyy')}`, 350, 78, { align: 'right' });

      doc.moveTo(40, 105).lineTo(555, 105).strokeColor('#E4E4E7').stroke();

      // 2. Client & Event Info
      doc.fillColor('#0D0D0D').fontSize(12).font('Helvetica-Bold').text('CLIENT & EVENT DETAILS', 40, 120);
      doc.fillColor('#27272A').fontSize(10).font('Helvetica');
      doc.text(`Client Name: ${booking.client_name}`, 40, 140);
      doc.text(`Phone: ${booking.phone}`, 40, 155);
      doc.text(`Email: ${booking.email}`, 40, 170);

      doc.text(`Event Date: ${format(new Date(booking.event_date), 'dd MMMM yyyy')}`, 300, 140);
      doc.text(`Event Type: ${booking.event_type}`, 300, 155);
      doc.text(`Venue: ${booking.venue || 'N/A'}`, 300, 170);

      doc.moveTo(40, 195).lineTo(555, 195).strokeColor('#E4E4E7').stroke();

      // 3. Package Information
      doc.fillColor('#0D0D0D').fontSize(12).font('Helvetica-Bold').text('PACKAGE SUMMARY', 40, 210);
      doc.fillColor('#27272A').fontSize(10).font('Helvetica');
      doc.text(`Package: ${booking.package_snapshot.name}`, 40, 230);
      doc.text(`Service Type: ${booking.package_snapshot.type}`, 40, 245);
      doc.text(`Season: ${booking.package_snapshot.season || 'Standard Season'}`, 40, 260);

      doc.fillColor('#0D0D0D').font('Helvetica-Bold');
      doc.text(`Package Price: BDT ${booking.package_snapshot.applied_price.toString()}`, 300, 230);
      doc.text(`Required Advance: BDT ${booking.package_snapshot.advance_amount.toString()}`, 300, 245);
      doc.fillColor('#D4AF37').text(`Remaining Balance: BDT ${booking.remaining_balance.toString()}`, 300, 260);

      doc.moveTo(40, 285).lineTo(555, 285).strokeColor('#E4E4E7').stroke();

      // 4. Payment Transactions Table
      doc.fillColor('#0D0D0D').fontSize(12).font('Helvetica-Bold').text('TRANSACTION LOG', 40, 300);

      let yPos = 325;
      doc.fillColor('#71717A').fontSize(9).font('Helvetica-Bold');
      doc.text('METHOD', 40, yPos);
      doc.text('TRANSACTION ID', 140, yPos);
      doc.text('DATE', 280, yPos);
      doc.text('STATUS', 380, yPos);
      doc.text('AMOUNT', 480, yPos, { align: 'right' });

      doc.moveTo(40, yPos + 15).lineTo(555, yPos + 15).strokeColor('#E4E4E7').stroke();
      yPos += 25;

      booking.payments.forEach((p) => {
        doc.fillColor('#27272A').fontSize(9).font('Helvetica');
        doc.text(p.method, 40, yPos);
        doc.text(p.transaction_id || 'N/A', 140, yPos);
        doc.text(format(new Date(p.created_at), 'dd MMM yyyy'), 280, yPos);

        if (p.status === 'Verified') {
          doc.fillColor('#16A34A').text('Verified', 380, yPos);
        } else {
          doc.fillColor('#D97706').text(p.status, 380, yPos);
        }

        doc.fillColor('#0D0D0D').font('Helvetica-Bold').text(`BDT ${p.amount.toString()}`, 480, yPos, { align: 'right' });
        yPos += 20;
      });

      // 5. Footer & Authenticity Stamp
      doc.moveTo(40, 720).lineTo(555, 720).strokeColor('#E4E4E7').stroke();
      doc.fillColor('#A1A1AA').fontSize(8).font('Helvetica').text(
        'This is a computer-generated receipt issued by Wedding Filmography. Valid without physical signature.',
        40,
        735,
        { align: 'center' }
      );

      doc.end();
    });
  }

  /**
   * Generate Financial Statement PDF
   */
  public static async generateFinancialReportPdf(reportData: any, periodLabel: string): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({ margin: 40, size: 'A4' });
      const buffers: Buffer[] = [];

      doc.on('data', buffers.push.bind(buffers));
      doc.on('end', () => resolve(Buffer.concat(buffers)));
      doc.on('error', reject);

      // 1. Header
      doc.fillColor('#D4AF37').fontSize(22).font('Helvetica-Bold').text('WEDDING FILMOGRAPHY', 40, 40);
      doc.fillColor('#71717A').fontSize(10).font('Helvetica').text('Financial Statement & Revenue Audit', 40, 68);

      doc.fillColor('#0D0D0D').fontSize(14).font('Helvetica-Bold').text('EXECUTIVE FINANCIAL REPORT', 320, 40, { align: 'right' });
      doc.fillColor('#D4AF37').fontSize(11).text(periodLabel, 320, 60, { align: 'right' });
      doc.fillColor('#71717A').fontSize(9).font('Helvetica').text(`Generated: ${format(new Date(), 'dd MMM yyyy HH:mm')}`, 320, 78, { align: 'right' });

      doc.moveTo(40, 105).lineTo(555, 105).strokeColor('#E4E4E7').stroke();

      // 2. Executive Summary Metrics Cards
      doc.fillColor('#0D0D0D').fontSize(12).font('Helvetica-Bold').text('PORTFOLIO FINANCIAL OVERVIEW', 40, 120);

      const overall = reportData.overall || {};
      let y = 145;

      doc.fillColor('#27272A').fontSize(10).font('Helvetica');
      doc.text('Total Contracted Bookings:', 40, y);
      doc.font('Helvetica-Bold').text(String(overall.total_bookings || 0), 220, y);

      doc.font('Helvetica').text('Gross Contract Value:', 40, y + 20);
      doc.font('Helvetica-Bold').text(`BDT ${overall.total_contract_value?.toLocaleString() || '0'}`, 220, y + 20);

      doc.font('Helvetica').text('Net Verified Collected Cash:', 40, y + 40);
      doc.fillColor('#16A34A').font('Helvetica-Bold').text(`BDT ${overall.total_collected_cash?.toLocaleString() || '0'}`, 220, y + 40);

      doc.fillColor('#27272A').font('Helvetica').text('Outstanding Client Receivables:', 40, y + 60);
      doc.fillColor('#DC2626').font('Helvetica-Bold').text(`BDT ${overall.total_outstanding_balance?.toLocaleString() || '0'}`, 220, y + 60);

      doc.moveTo(40, y + 90).lineTo(555, y + 90).strokeColor('#E4E4E7').stroke();

      // 3. Collections by Payment Channel
      y += 110;
      doc.fillColor('#0D0D0D').fontSize(12).font('Helvetica-Bold').text('COLLECTIONS BY PAYMENT CHANNEL', 40, y);

      y += 25;
      doc.fillColor('#71717A').fontSize(9).font('Helvetica-Bold');
      doc.text('CHANNEL / METHOD', 40, y);
      doc.text('TRANSACTION COUNT', 220, y);
      doc.text('TOTAL COLLECTED', 450, y, { align: 'right' });

      doc.moveTo(40, y + 15).lineTo(555, y + 15).strokeColor('#E4E4E7').stroke();
      y += 25;

      const methods = reportData.payments_by_method || [];
      methods.forEach((m: any) => {
        doc.fillColor('#27272A').fontSize(9).font('Helvetica');
        doc.text(m._id || 'Unknown', 40, y);
        doc.text(String(m.transaction_count || 0), 220, y);
        doc.fillColor('#0D0D0D').font('Helvetica-Bold').text(`BDT ${m.total_collected?.toLocaleString() || '0'}`, 450, y, { align: 'right' });
        y += 20;
      });

      // 4. Footer
      doc.moveTo(40, 740).lineTo(555, 740).strokeColor('#E4E4E7').stroke();
      doc.fillColor('#A1A1AA').fontSize(8).font('Helvetica').text(
        'CONFIDENTIAL & PROPRIETARY — Studio Financial Statement Generated by Wedding Filmography Management Platform.',
        40,
        755,
        { align: 'center' }
      );

      doc.end();
    });
  }
}
