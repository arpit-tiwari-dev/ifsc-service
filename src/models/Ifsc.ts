import mongoose from 'mongoose';

const IfscSchema = new mongoose.Schema({
    ifsc: { type: String, required: true, unique: true },
    bank: String,
    branch: String,
    address: String,
    contact: String,
    city: String,
    district: String,
    state: String,
    lastUpdated: { type: Date, default: Date.now }
});

export const IfscModel = mongoose.model('Ifsc', IfscSchema);
