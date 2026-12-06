import mongoose, { Schema, Document } from 'mongoose';
export interface ITransfer extends Document {
  senderId: mongoose.Types.ObjectId; senderName: string;
  recipientIds: mongoose.Types.ObjectId[]; recipientNames: string[];
  roomId: mongoose.Types.ObjectId; roomCode: string;
  fileName: string; fileSize: number; fileType: string; fileHash: string;
  encryptionAlgorithm: string; transferStatus: 'pending'|'in-progress'|'completed'|'failed'|'interrupted';
  integrityStatus: 'pending'|'passed'|'failed'; createdAt: Date; completedAt?: Date;
}
const TransferSchema = new Schema<ITransfer>({
  senderId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  senderName: { type: String, required: true },
  recipientIds: [{ type: Schema.Types.ObjectId, ref: 'User' }],
  recipientNames: [String],
  roomId: { type: Schema.Types.ObjectId, ref: 'Room', required: true, index: true },
  roomCode: { type: String, required: true, uppercase: true, index: true },
  fileName: { type: String, required: true }, fileSize: { type: Number, required: true }, fileType: { type: String, default: '' },
  fileHash: { type: String, required: true },
  encryptionAlgorithm: { type: String, default: 'AES-256-GCM' },
  transferStatus: { type: String, enum: ['pending','in-progress','completed','failed','interrupted'], default: 'pending', index: true },
  integrityStatus: { type: String, enum: ['pending','passed','failed'], default: 'pending' },
  completedAt: Date,
}, { timestamps: { createdAt: true, updatedAt: true } });
export default mongoose.models.Transfer || mongoose.model<ITransfer>('Transfer', TransferSchema);
