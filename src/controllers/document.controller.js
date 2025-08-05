const Document = require('../models/document.model');
const User = require('../models/user.model');
const mongoose = require('mongoose');
const { uploadToPinata } = require('../services/pinata.service');
const { fetchFromIPFS } = require('../services/pinata.service');
const jsdiff = require('diff');

exports.createDocument = async (req, res) => {
  try {
    const { title, content } = req.body;
    const ownerId = req.user.id;

    const hash = await uploadToPinata(content, `${title.replace(/ /g, '_')}.txt`);

    const newDoc = await Document.create({
      title,
      content,
      owner: ownerId,
      blockchainHash: hash,
      permissions: [],
    });

    res.status(201).json({ message: 'Document created', document: newDoc });
  } catch (err) {
    res.status(500).json({ message: 'Error creating document', error: err.message });
  }
};

/* exports.editDocument = async (req, res) => {
  try {
    const docId = req.params.id;
    const { content } = req.body;
    const userId = req.user.id;

    const doc = await Document.findById(docId);
    if (!doc) return res.status(404).json({ message: 'Document not found' });

    const isOwner = doc.owner.toString() === userId;
    const isEditor = doc.permissions.some(p => p.user.toString() === userId && p.role === 'editor');

    if (!isOwner && !isEditor) {
      return res.status(403).json({ message: 'Not authorized to edit this document' });
    }

    const hash = await uploadToPinata(content, `${doc.title.replace(/ /g, '_')}_v${doc.version + 1}.txt`);

    doc.content = content;
    doc.version += 1;
    doc.blockchainHash = hash;
    await doc.save();

    res.status(200).json({ message: 'Document updated', document: doc });
  } catch (err) {
    res.status(500).json({ message: 'Error editing document', error: err.message });
  }
};
 */
exports.editDocument = async (req, res) => {
  try {
    const docId = req.params.id;
    const { content, title } = req.body;
    const userId = req.user.id;
    const document = await Document.findById(docId);

    if (!document) return res.status(404).json({ message: 'Document not found' });

    const isOwner = document.owner.equals(userId);
    const isEditor = document.permissions.some(
      (p) => p.user.equals(userId) && p.role === 'editor'
    );

    if (!isOwner && !isEditor) {
      return res.status(403).json({ message: 'You do not have permission to edit this document' });
    }

    document.versions.push({
      version: document.version,
      content: document.content,
      editedBy: userId,
      blockchainHash: document.blockchainHash // optional
    });
    
    document.content = content || document.content; // Update content if provided
    document.title = title || document.title; // Update title if provided 
    document.version += 1;
    document.auditTrail.push({
      user: req.user.id,
      action: 'edited'
    });
    
    await document.save();

    return res.status(200).json({ message: 'Document updated successfully', document });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Server error' });
  }
};
// Get a single document by ID with permission check
/* exports.getDocumentById = async (req, res) => {
  try {
    const docId = req.params.id;
    const userId = req.user.id;

    const doc = await Document.findById(docId);
    if (!doc) return res.status(404).json({ message: 'Document not found' });

    const isOwner = doc.owner.toString() === userId;
    const hasAccess = isOwner || doc.permissions.some(p => p.user.toString() === userId);
    if (!hasAccess) return res.status(403).json({ message: 'Access denied' });

    const ipfsContent = await fetchFromIPFS(doc.blockchainHash);

    const isAuthentic = ipfsContent.trim() === doc.content.trim()

    res.status(200).json({ document: doc, isAuthentic });
  } catch (err) {
    res.status(500).json({ message: 'Error fetching document', error: err.message });
  }
}; */
exports.getDocumentById = async (req, res) => {
  try {
    const docId = req.params.id;
    const userId = req.user.id;

    const doc = await Document.findById(docId).populate('permissions.user').populate('owner');
    if (!doc) return res.status(404).json({ message: 'Document not found' });

    const isOwner = doc.owner._id.toString() === userId;
    const permissionEntry = doc.permissions.find(p => p.user._id.toString() === userId);

    const hasAccess = isOwner || permissionEntry;
    if (!hasAccess) return res.status(403).json({ message: 'Access denied' });
    
    const ipfsContent = await fetchFromIPFS(doc.blockchainHash);
    const isAuthentic = ipfsContent.trim() === doc.content.trim();

    doc.auditTrail.push({
      user: userId,
      action: 'viewed'
    });
    await doc.save();

    res.status(200).json({
      document: doc,
      accessRole: isOwner ? 'owner' : permissionEntry?.role || null,
      isAuthentic,
    });
  } catch (err) {
    console.error('Error in getDocumentById:', err);
    res.status(500).json({ message: 'Error fetching document', error: err.message });
  }
};

// Get all documents owned or shared with the user 
exports.getDocuments = async (req, res) => {
  try {
    const userId = req.user.id;

    const docs = await Document.find({
      isMainBranch: true,
      $or: [
        { owner: userId },
        { 'permissions.user': userId }
      ]
    });

    res.status(200).json({ documents: docs });
  } catch (err) {
    res.status(500).json({ message: 'Error fetching documents', error: err.message });
  }
};

exports.addPermission = async (req, res) => {
  const { id } = req.params;
  const { email, role } = req.body;


  const user = await User.findOne({ email: email });

  if (!['editor', 'viewer'].includes(role)) {
    return res.status(400).json({ message: 'Invalid role provided.' });
  }

  if (!mongoose.Types.ObjectId.isValid(user._id)) {
    return res.status(400).json({ message: 'Invalid user ID' });
  }

  try {
    const document = await Document.findById(id);
    if (!document) return res.status(404).json({ message: 'Document not found' });

    // Only the owner can assign permissions
    if (!document.owner.equals(req.user._id)) {
      return res.status(403).json({ message: 'Only the owner can update permissions' });
    }

    // Check for existing permission
    const alreadyExists = document.permissions.some(
      (perm) => perm.user.toString() === user._id && perm.role === role
    );
    if (alreadyExists) {
      return res.status(400).json({ message: 'User already has this permission' });
    }

    // Add permission
    document.permissions.push({ user: user._id, role });
    await document.save();

    return res.status(200).json({ message: `Permission added: ${role}` });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Server error' });
  }
};

exports.removePermission = async (req, res) => {
  try {
    const docId = req.params.id;
    const userIdToRemove = req.query.userId;
    const requesterId = req.user.id;

    const doc = await Document.findById(docId);
    if (!doc) return res.status(404).json({ message: 'Document not found' });

    if (doc.owner.toString() !== requesterId) {
      return res.status(403).json({ message: 'Only the owner can remove permissions' });
    }

    const updatedPermissions = doc.permissions.filter(
      (perm) => perm.user.toString() !== userIdToRemove
    );

    if (updatedPermissions.length === doc.permissions.length) {
      return res.status(404).json({ message: 'Permission not found for specified user' });
    }

    doc.permissions = updatedPermissions;
    await doc.save();

    res.status(200).json({ message: 'Permission removed successfully' });
  } catch (err) {
    console.error('Remove permission error:', err);
    res.status(500).json({ message: 'Failed to remove permission', error: err.message });
  }
};

exports.getAuditTrail = async (req, res) => {
  try {
    const doc = await Document.findById(req.params.id).populate('auditTrail.user', 'name email');
    if (!doc) return res.status(404).json({ message: 'Document not found' });

    // Only owner or permissioned users can see audit log
    const userId = req.user.id;
    const isOwner = doc.owner.toString() === userId;
    const hasAccess = isOwner || doc.permissions.some(p => p.user.toString() === userId);

    if (!hasAccess) return res.status(403).json({ message: 'Access denied' });

    res.status(200).json({ auditTrail: doc.auditTrail });
  } catch (err) {
    res.status(500).json({ message: 'Error fetching audit trail', error: err.message });
  }
};

exports.rollbackDocument = async (req, res) => {
  try {
    const { id, version } = req.params;
    const userId = req.user.id;

    const doc = await Document.findById(id);
    if (!doc) return res.status(404).json({ message: 'Document not found' });

    const isOwner = doc.owner.toString() === userId;
    if (!isOwner)
      return res.status(403).json({ message: 'Only the owner can rollback versions' });

    const targetVersion = doc.versions.find(v => v.version.toString() === version);
    if (!targetVersion)
      return res.status(404).json({ message: 'Version not found' });

    // Push current version into history before rollback
    doc.versions.push({
      version: doc.version,
      content: doc.content,
      editedBy: userId,
      blockchainHash: doc.blockchainHash
    });

    doc.content = targetVersion.content;
    doc.version += 1;
    doc.auditTrail.push({ user: userId, action: 'edited (rollback)' });

    await doc.save();
    res.status(200).json({ message: `Rolled back to version ${version}`, document: doc });
  } catch (err) {
    res.status(500).json({ message: 'Rollback failed', error: err.message });
  }
};

exports.getDocumentVersions = async (req, res) => {
  try {
    const doc = await Document.findById(req.params.id)
      .populate('versions.editedBy', 'name email');

    if (!doc) return res.status(404).json({ message: 'Document not found' });

    const userId = req.user.id;
    const isOwner = doc.owner.toString() === userId;
    const hasAccess = isOwner || doc.permissions.some(p => p.user.toString() === userId);

    if (!hasAccess) return res.status(403).json({ message: 'Access denied' });

    res.status(200).json({ versions: doc.versions });
  } catch (err) {
    res.status(500).json({ message: 'Error fetching versions', error: err.message });
  }
};

exports.createBranch = async (req, res) => {
  const { branchName } = req.body;
  const baseDocId = req.params.id;
  const userId = req.user.id;

  try {
    const baseDoc = await Document.findById(baseDocId);
    if (!baseDoc) return res.status(404).json({ message: 'Base document not found' });

    if (!branchName) {
      return res.status(400).json({ message: 'Invalid branch name. Branch name is required.' });
    }

    const existingBranch = await Document.findOne({
      baseDocument: baseDoc._id,
      branchName: { $regex: new RegExp(`^${branchName}$`, 'i') }, // case-insensitive match
    });

    if (existingBranch) {
      return res.status(400).json({
        message: 'branch name already exists.',
      });
    }

    const isOwnerOrEditor = baseDoc.owner.equals(userId) || baseDoc.permissions.some(p => p.user.equals(userId) && p.role === 'editor');
    if (!isOwnerOrEditor) return res.status(403).json({ message: 'Not authorized to branch this document' });

    const newBranch = new Document({
      title: `${baseDoc.title} [${branchName}]`,
      content: baseDoc.content,
      owner: userId,
      version: 1,
      baseDocument: baseDoc._id,
      branchName,
      isMainBranch: false,
      permissions: baseDoc.permissions, // inherit permissions
    });

    await newBranch.save();

    res.status(201).json({ message: 'Branch created', branch: newBranch });
  } catch (err) {
    res.status(500).json({ message: 'Error creating branch', error: err.message });
  }
};

exports.mergeBranch = async (req, res) => {
  const targetDocId = req.params.id;
  const { branchId } = req.body;
  const userId = req.user.id;

  try {
    const targetDoc = await Document.findById(targetDocId);
    const branchDoc = await Document.findById(branchId);

    if (!targetDoc || !branchDoc)
      return res.status(404).json({ message: 'Target or branch document not found' });

    const isOwner = targetDoc.owner.equals(userId);
    if (!isOwner) return res.status(403).json({ message: 'Only owner can merge' });

    if (!branchDoc.baseDocument.equals(targetDoc._id))
      return res.status(400).json({ message: 'Branch does not originate from target document' });

    const diff = jsdiff.diffWords(targetDoc.content, branchDoc.content);

    // Auto-merge: naive version — overwrite content for now
    targetDoc.content = branchDoc.content;
    targetDoc.version += 1;
    await targetDoc.save();

    res.status(200).json({ message: 'Merge successful', diff });
  } catch (err) {
    res.status(500).json({ message: 'Error during merge', error: err.message });
  }
};

exports.getBranches = async (req, res) => {
  const baseDocId = req.params.id;

  try {
    const branches = await Document.find({ baseDocument: baseDocId });
    res.status(200).json({ branches });
  } catch (err) {
    res.status(500).json({ message: 'Error fetching branches', error: err.message });
  }
};

