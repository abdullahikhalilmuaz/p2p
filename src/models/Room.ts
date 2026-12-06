import mongoose, { Schema, Document } from 'mongoose';
export interface IRoom extends Document {
  roomCode: string; hostId: mongoose.Types.ObjectId; hostName: string;
  participants: { userId: mongoose.Types.ObjectId; name: string; joinedAt: Date }[];
  status: 'active'|'closed'; createdAt: Date; updatedAt: Date; expiresAt: Date;
}
const RoomSchema = new Schema<IRoom>({
  roomCode: { type: String, required: true, unique: true, uppercase: true, index: true },
  hostId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  hostName: { type: String, required: true },
  participants: [{ userId: { type: Schema.Types.ObjectId, ref: 'User' }, name: String, joinedAt: { type: Date, default: Date.now } }],
  status: { type: String, enum: ['active','closed'], default: 'active', index: true },
  expiresAt: { type: Date, default: () => new Date(Date.now()+24*60*60*1000) },
}, { timestamps: true });
RoomSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
export default mongoose.models.Room || mongoose.model<IRoom>('Room', RoomSchema);
