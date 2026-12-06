import mongoose, { Schema, Document } from 'mongoose';
export interface IMessage extends Document { roomId: mongoose.Types.ObjectId; roomCode: string; senderId: mongoose.Types.ObjectId; senderName: string; message: string; createdAt: Date; }
const MessageSchema = new Schema<IMessage>({
  roomId: { type: Schema.Types.ObjectId, ref: 'Room', required: true, index: true },
  roomCode: { type: String, required: true, uppercase: true, index: true },
  senderId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  senderName: { type: String, required: true },
  message: { type: String, required: true, maxlength: 2000 },
}, { timestamps: { createdAt: true, updatedAt: false } });
export default mongoose.models.Message || mongoose.model<IMessage>('Message', MessageSchema);
