import { Schema, type Document, type Types } from 'mongoose';
import { CREDIT_TRANSACTION_TYPES, type CreditTransactionType } from '@creefi/shared-types';
import { registerModel } from '../lib/model';

export interface CreditTransaction {
  type: CreditTransactionType;
  amount: number;
  ref?: Types.ObjectId;
  createdAt: Date;
}

export interface CreditWalletDoc extends Document<Types.ObjectId> {
  brandId: Types.ObjectId;
  /** Spendable credits ("available"). */
  balance: number;
  /** Credits held against pending proposals — ADR-0002. Always 0 under V1. */
  reserved: number;
  transactions: CreditTransaction[];
  createdAt: Date;
  updatedAt: Date;
}

const CreditTransactionSchema = new Schema<CreditTransaction>(
  {
    type: { type: String, enum: CREDIT_TRANSACTION_TYPES, required: true },
    amount: { type: Number, required: true, min: 0 },
    // Points at the Proposal for a spend, the payment order for a purchase —
    // this is what makes the admin credit ledger traceable (PRD 7.4).
    ref: { type: Schema.Types.ObjectId },
    createdAt: { type: Date, required: true, default: () => new Date() },
  },
  { _id: false },
);

const CreditWalletSchema = new Schema<CreditWalletDoc>(
  {
    brandId: { type: Schema.Types.ObjectId, ref: 'BrandProfile', required: true },
    // Guarded by the atomic spend transaction (CLAUDE.md Rule 11 / Section 6.3);
    // min: 0 is the last line of defence against a negative balance.
    balance: { type: Number, required: true, default: 0, min: 0 },
    // Guarded by conditional $inc inside the same transactions as balance.
    reserved: { type: Number, required: true, default: 0, min: 0 },
    transactions: { type: [CreditTransactionSchema], default: [] },
  },
  { timestamps: true },
);

CreditWalletSchema.index({ brandId: 1 }, { unique: true });
CreditWalletSchema.index({ 'transactions.createdAt': -1 });

export const CreditWallet = registerModel<CreditWalletDoc>('CreditWallet', CreditWalletSchema);
