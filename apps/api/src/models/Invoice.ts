import { Schema, type Document, type Types } from 'mongoose';
import { registerModel } from '../lib/model';

/**
 * GST invoice for a fulfilled payment (PRD 7.2 — "auto-generated GST/TDS
 * invoice"). One per payment, enforced by a unique index: a second invoice for
 * the same payment is a second tax document for money received once.
 */
export interface InvoiceDoc extends Document<Types.ObjectId> {
  brandId: Types.ObjectId;
  paymentOrderId: Types.ObjectId;
  invoiceNumber: string;
  subtotalPaise: number;
  gstPaise: number;
  totalPaise: number;
  gstRate: number;
  placeOfSupply: string;
  issuedAt: Date;
}

const InvoiceSchema = new Schema<InvoiceDoc>(
  {
    brandId: { type: Schema.Types.ObjectId, ref: 'BrandProfile', required: true },
    paymentOrderId: { type: Schema.Types.ObjectId, ref: 'PaymentOrder', required: true },
    invoiceNumber: { type: String, required: true },
    subtotalPaise: { type: Number, required: true, min: 0 },
    gstPaise: { type: Number, required: true, min: 0 },
    totalPaise: { type: Number, required: true, min: 0 },
    gstRate: { type: Number, required: true, min: 0 },
    // The brand's state decides CGST/SGST vs IGST treatment downstream.
    placeOfSupply: { type: String, required: true },
    issuedAt: { type: Date, required: true, default: () => new Date() },
  },
  { timestamps: false },
);

InvoiceSchema.index({ invoiceNumber: 1 }, { unique: true });
InvoiceSchema.index({ paymentOrderId: 1 }, { unique: true });
InvoiceSchema.index({ brandId: 1, issuedAt: -1 });

export const Invoice = registerModel<InvoiceDoc>('Invoice', InvoiceSchema);
