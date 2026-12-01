const mongoose = require('mongoose');

// Users created on first login (Google or GitHub)
const userSchema = new mongoose.Schema({
    provider:   { type: String, enum: ['google', 'github'], required: true },
    providerId: { type: String, required: true },
    email:      { type: String },
    name:       { type: String },
    avatar:     { type: String }
}, { timestamps: true });

// The same person id can exist in two providers, so the pair must be unique
userSchema.index({ provider: 1, providerId: 1 }, { unique: true });

module.exports = mongoose.models.User || mongoose.model('User', userSchema, 'users');
