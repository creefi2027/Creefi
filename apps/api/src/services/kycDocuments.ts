import mongoose from 'mongoose';
import { Readable } from 'node:stream';
import { ConflictError, NotFoundError, ValidationError } from '../lib/errors';
import { VerificationRequest } from '../models/VerificationRequest';

/**
 * KYC documents for the Pro Creator badge (PRD 6.8), stored in MongoDB GridFS.
 *
 * Kept inside the approved stack (Rule 1/5): no third-party object store, and
 * the documents live and die with the database's own backups and erasure.
 * Access rules:
 *   - a creator can upload, list and remove their own unattached documents;
 *   - once attached to a request, only an admin can read them, and every read
 *     is written to the audit log by the admin route;
 *   - account deletion removes every file (DPDP, Section 11).
 * A storage key is `kyc:<ObjectId>`; the document itself never travels in a
 * JSON response.
 */

export const KYC_MAX_BYTES = 5 * 1024 * 1024;
export const KYC_MAX_PENDING = 6;
export const KYC_MIME_TYPES = ['application/pdf', 'image/jpeg', 'image/png'] as const;
export type KycMime = (typeof KYC_MIME_TYPES)[number];

// Native driver (GridFS): Mongoose's sanitizeFilter does not apply here, and
// every filter below is built from server-side values only.
const BUCKET = 'kycDocs';

function bucket() {
  const db = mongoose.connection.db;
  if (!db) throw new Error('kycDocuments: database not connected');
  return new mongoose.mongo.GridFSBucket(db, { bucketName: BUCKET });
}

/** Trust the bytes, not the header: check the file's magic number. */
function sniff(buf: Buffer): KycMime | null {
  if (buf.length >= 5 && buf.subarray(0, 5).toString('latin1') === '%PDF-') return 'application/pdf';
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
  if (
    buf.length >= 8 &&
    buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  ) {
    return 'image/png';
  }
  return null;
}

const keyOf = (id: mongoose.Types.ObjectId | string) => `kyc:${id.toString()}`;
export const idFromKey = (key: string): mongoose.Types.ObjectId | null => {
  const m = /^kyc:([a-f0-9]{24})$/.exec(key);
  return m?.[1] ? new mongoose.Types.ObjectId(m[1]) : null;
};

interface FileDoc {
  _id: mongoose.Types.ObjectId;
  length: number;
  uploadDate: Date;
  metadata?: { creatorId?: string; mime?: KycMime; name?: string };
}

const filesFor = (creatorId: string) =>
  bucket().find({ 'metadata.creatorId': creatorId }).sort({ uploadDate: -1 }).toArray() as Promise<FileDoc[]>;

/** Keys already attached to any of this creator's requests. */
async function attachedKeys(creatorId: string): Promise<Set<string>> {
  const reqs = await VerificationRequest.find({ creatorId }).select('+kycDocs');
  return new Set(reqs.flatMap((r) => r.kycDocs));
}

export async function uploadKycDocument(creatorId: string, body: Buffer, name: string) {
  if (!Buffer.isBuffer(body) || body.length === 0) {
    throw new ValidationError([{ field: 'file', message: 'the file is empty' }]);
  }
  if (body.length > KYC_MAX_BYTES) {
    throw new ValidationError([{ field: 'file', message: 'files must be 5 MB or smaller' }]);
  }
  const mime = sniff(body);
  if (!mime) {
    throw new ValidationError([{ field: 'file', message: 'upload a PDF, JPEG or PNG' }]);
  }

  const attached = await attachedKeys(creatorId);
  const loose = (await filesFor(creatorId)).filter((f) => !attached.has(keyOf(f._id)));
  if (loose.length >= KYC_MAX_PENDING) {
    throw new ConflictError(`You can hold at most ${KYC_MAX_PENDING} documents before applying`);
  }

  const safeName = name.replace(/[^\w.\- ]+/g, '').slice(0, 80) || 'document';
  const id = new mongoose.Types.ObjectId();
  await new Promise<void>((resolve, reject) => {
    Readable.from(body)
      .pipe(bucket().openUploadStreamWithId(id, safeName, { metadata: { creatorId, mime, name: safeName } }))
      .on('finish', () => resolve())
      .on('error', reject);
  });
  return { key: keyOf(id), name: safeName, mime, bytes: body.length };
}

/** The creator's own documents (names and sizes only), with attachment state. */
export async function listKycDocuments(creatorId: string) {
  const [files, attached] = await Promise.all([filesFor(creatorId), attachedKeys(creatorId)]);
  return files.map((f) => ({
    key: keyOf(f._id),
    name: f.metadata?.name ?? 'document',
    mime: f.metadata?.mime ?? 'application/pdf',
    bytes: f.length,
    uploadedAt: f.uploadDate.toISOString(),
    attached: attached.has(keyOf(f._id)),
  }));
}

/** Remove a document that is not yet part of an application. */
export async function removeKycDocument(creatorId: string, key: string) {
  const id = idFromKey(key);
  if (!id) throw new NotFoundError('Document not found');
  const [file] = (await bucket().find({ _id: id, 'metadata.creatorId': creatorId }).toArray()) as FileDoc[];
  if (!file) throw new NotFoundError('Document not found');
  if ((await attachedKeys(creatorId)).has(key)) {
    throw new ConflictError('This document is part of an application and can no longer be removed');
  }
  await bucket().delete(id);
}

/** Every key must be one of this creator's own uploads. */
export async function assertOwnKeys(creatorId: string, keys: string[]) {
  const ids = keys.map(idFromKey).filter((id): id is mongoose.Types.ObjectId => id !== null);
  if (ids.length !== keys.length) {
    throw new ValidationError([{ field: 'kycDocs', message: 'unknown document' }]);
  }
  const found = (await bucket()
    .find({ _id: { $in: ids }, 'metadata.creatorId': creatorId })
    .toArray()) as FileDoc[];
  if (found.length !== new Set(keys).size) {
    throw new ValidationError([{ field: 'kycDocs', message: 'unknown document' }]);
  }
}

/** Admin read. The caller audits. */
export async function openKycDocument(key: string) {
  const id = idFromKey(key);
  if (!id) throw new NotFoundError('Document not found');
  const [file] = (await bucket().find({ _id: id }).toArray()) as FileDoc[];
  if (!file) throw new NotFoundError('Document not found');
  return {
    stream: bucket().openDownloadStream(id),
    mime: file.metadata?.mime ?? 'application/octet-stream',
    name: file.metadata?.name ?? 'document',
    bytes: file.length,
  };
}

/** DPDP erasure: every KYC file this creator ever uploaded. */
export async function purgeKycDocuments(creatorId: string): Promise<number> {
  const files = await filesFor(creatorId);
  for (const f of files) await bucket().delete(f._id);
  return files.length;
}
