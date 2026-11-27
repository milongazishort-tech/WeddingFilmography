import { describe, it, expect } from 'vitest';
import { PdfService } from '../src/services/pdf.service.js';
import mongoose from 'mongoose';

describe('PDF Generation Service', () => {
  it('should generate official payment receipt PDF with valid PDF magic bytes', async () => {
    const mockBooking: any = {
      order_id: '00001 WFG',
      client_name: 'Zubair Rahman',
      phone: '01711223344',
      email: 'zubair@example.com',
      event_date: new Date('2026-12-15'),
      event_type: 'Wedding',
      venue: 'Sena Malancha, Dhaka',
      package_snapshot: {
        name: 'Royal Heritage Wedding',
        type: 'Photography & Cinematography',
        season: 'Peak Season',
        applied_price: new mongoose.Types.Decimal128('75000'),
        advance_amount: new mongoose.Types.Decimal128('25000')
      },
      remaining_balance: new mongoose.Types.Decimal128('50000'),
      payments: [
        {
          method: 'bKash',
          transaction_id: '8N76AS21',
          created_at: new Date(),
          status: 'Verified',
          amount: new mongoose.Types.Decimal128('25000')
        }
      ]
    };

    const pdfBuffer = await PdfService.generatePaymentReceipt(mockBooking);

    expect(pdfBuffer).toBeInstanceOf(Buffer);
    expect(pdfBuffer.length).toBeGreaterThan(1000);
    // Check %PDF- magic header
    expect(pdfBuffer.subarray(0, 5).toString()).toBe('%PDF-');
  });

  it('should generate executive financial report PDF with valid PDF magic bytes', async () => {
    const mockReportData = {
      overall: {
        total_contract_value: 350000,
        total_collected_cash: 200000,
        total_outstanding_balance: 150000,
        total_bookings: 5
      },
      payments_by_method: [
        { _id: 'bKash', total_collected: 120000, transaction_count: 4 },
        { _id: 'Bank Transfer', total_collected: 80000, transaction_count: 1 }
      ]
    };

    const pdfBuffer = await PdfService.generateFinancialReportPdf(mockReportData, '2026-12');

    expect(pdfBuffer).toBeInstanceOf(Buffer);
    expect(pdfBuffer.length).toBeGreaterThan(1000);
    expect(pdfBuffer.subarray(0, 5).toString()).toBe('%PDF-');
  });
});
