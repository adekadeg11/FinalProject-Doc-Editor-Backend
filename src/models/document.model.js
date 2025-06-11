const mongoose = require('mongoose');

const documentSchema = new mongoose.Schema({
  title: { type: String, required: true },
  content: { type: String, default: '' },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  version: { type: Number, default: 1 },

  blockchainHash: { type: String }, // CID from IPFS

  permissions: [
    {
      user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      role: { type: String, enum: ['editor', 'viewer'] },
    },
  ],

  auditTrail: [
    {
      user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      action: { type: String, enum: ['viewed', 'edited'] },
      timestamp: { type: Date, default: Date.now }
    }
  ],

  versions: [
    {
      version: { type: Number },
      content: { type: String },
      editedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      timestamp: { type: Date, default: Date.now },
      blockchainHash: { type: String }
    }
  ],

  //Branching & Merging
  baseDocument: { type: mongoose.Schema.Types.ObjectId, ref: 'Document', default: null }, // points to original
  branchName: { type: String, default: null }, // e.g., 'fix-header'
  isMainBranch: { type: Boolean, default: true },
  mergedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'Document', default: null }, // if merged into another doc

}, { timestamps: true });

module.exports = mongoose.model('Document', documentSchema);