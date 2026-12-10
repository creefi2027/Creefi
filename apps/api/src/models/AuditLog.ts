import { Schema, type Document, type Types } from 'mongoose';
import { registerModel } from '../lib/model';

/**
 * Every admin mutation writes one of these — CLAUDE.md Section 5, no exceptions.
 * Must stay queryable at 100K+ records (PRD 11.3), hence the compound indexes.
 */
export interface AuditLogDoc extends Document<Types.ObjectId> {
  adminId: Types.ObjectId;
  action: string;
  targetType: string;
  targetId: Types.ObjectId;
  metadata?: Record<string, unknown>;
  timestamp: Date;
}

const AuditLogSchema = new Schema<AuditLogDoc>(
  {
    adminId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    action: { type: String, required: true, trim: true },
    targetType: { type: String, required: true, trim: true },
    targetId: { type: Schema.Types.ObjectId, required: true },
    metadata: { type: Schema.Types.Mixed },
    timestamp: { type: Date, required: true, default: () => new Date() },
  },
  { timestamps: false },
);

AuditLogSchema.index({ timestamp: -1 });
AuditLogSchema.index({ adminId: 1, timestamp: -1 });
AuditLogSchema.index({ targetType: 1, targetId: 1, timestamp: -1 });

export const AuditLog = registerModel<AuditLogDoc>('AuditLog', AuditLogSchema);
