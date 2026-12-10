import type { ClientSession } from 'mongoose';
import { getPricingConfig } from './pricingConfig';
import { BrandProfile } from '../../models/BrandProfile';
import { Invoice, type InvoiceDoc } from '../../models/Invoice';
import type { PaymentOrderDoc } from '../../models/PaymentOrder';

/**
 * Indian financial year label, e.g. 2026-27. The FY starts on 1 April, so
 * January to March belongs to the year that began the previous April.
 */
function financialYear(date: Date): string {
  const year = date.getUTCFullYear();
  const startYear = date.getUTCMonth() >= 3 ? year : year - 1;
  return `${startYear}-${String((startYear + 1) % 100).padStart(2, '0')}`;
}

/**
 * Sequential invoice number, per financial year: CRF/2026-27/000123.
 *
 * Counted from existing invoices in the same year inside the caller's
 * transaction. A dedicated counter document would scale further; at Creefi's
 * volume this stays correct because the unique index on invoiceNumber rejects a
 * collision outright rather than issuing two documents with the same number.
 */
async function nextInvoiceNumber(issuedAt: Date, session?: ClientSession): Promise<string> {
  const fy = financialYear(issuedAt);
  const query = Invoice.countDocuments({ invoiceNumber: new RegExp(`^CRF/${fy}/`) });
  if (session) query.session(session);
  const used = await query;

  return `CRF/${fy}/${String(used + 1).padStart(6, '0')}`;
}

/**
 * Issues the GST invoice for a fulfilled payment.
 *
 * The stored amount is GST-inclusive, so the subtotal is derived back out of it
 * rather than recomputed from the price list — the invoice must reconcile to
 * the money that actually moved, not to what the catalogue says today.
 */
export async function issueInvoice(
  order: PaymentOrderDoc,
  session?: ClientSession,
): Promise<InvoiceDoc> {
  const brandQuery = BrandProfile.findById(order.brandId).select('city');
  if (session) brandQuery.session(session);
  const brand = await brandQuery;

  const { gstRatePercent } = await getPricingConfig();
  const subtotal = Math.round((order.amountPaise * 100) / (100 + gstRatePercent));
  const gstPaise = order.amountPaise - subtotal;

  const issuedAt = new Date();
  const invoiceNumber = await nextInvoiceNumber(issuedAt, session);

  const [invoice] = await Invoice.create(
    [
      {
        brandId: order.brandId,
        paymentOrderId: order._id,
        invoiceNumber,
        subtotalPaise: subtotal,
        gstPaise,
        totalPaise: order.amountPaise,
        gstRate: gstRatePercent,
        placeOfSupply: brand?.city ?? 'West Bengal',
        issuedAt,
      },
    ],
    { session },
  );

  if (!invoice) throw new Error('issueInvoice: create returned no document');
  return invoice;
}

export async function listInvoices(brandId: string) {
  return Invoice.find({ brandId }).sort({ issuedAt: -1 }).limit(50);
}
