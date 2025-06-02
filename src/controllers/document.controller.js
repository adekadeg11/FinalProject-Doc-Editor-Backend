const Document = require('../models/document.model');
const { uploadToPinata } = require('../services/pinata.service');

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

exports.editDocument = async (req, res) => {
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
