const express = require('express');
const router = express.Router();
const { createDocument, 
    editDocument, 
    getDocumentById, 
    getDocuments, 
    addPermission, 
    removePermission, 
    getAuditTrail, 
    rollbackDocument, 
    getDocumentVersions, 
    createBranch,
    mergeBranch,
    getBranches } = require('../controllers/document.controller');
const { protect } = require('../middleware/auth.middleware');

/**
 * @swagger
 * tags:
 *   name: Documents
 *   description: Document creation, editing & versioning
 */

/**
 * @swagger
 * /documents:
 *   post:
 *     summary: Create a new document
 *     tags: [Documents]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [title, content]
 *             properties:
 *               title:
 *                 type: string
 *               content:
 *                 type: string
 *     responses:
 *       201:
 *         description: Document created
 */
router.post('/', protect, createDocument);

/**
 * @swagger
 * /documents/{id}:
 *   put:
 *     summary: Edit a document (RBAC)
 *     tags: [Documents]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [content]
 *             properties:
 *               content:
 *                 type: string
 *     responses:
 *       200:
 *         description: Document updated
 */
router.put('/:id', protect, editDocument);

/**
 * @swagger
 * /documents:
 *   get:
 *     summary: Get all documents owned or accessible by the user
 *     tags: [Documents]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of documents
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 documents:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Document'
 *       401:
 *         description: Unauthorized
 */
router.get('/', protect, getDocuments);

/**
 * @swagger
 * /documents/{id}:
 *   get:
 *     summary: Get a single document by ID if authorized
 *     tags: [Documents]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         description: Document ID
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Document object
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Document'
 *       403:
 *         description: Access denied
 *       404:
 *         description: Document not found
 *       401:
 *         description: Unauthorized
 */
router.get('/:id', protect, getDocumentById);

/**
 * @swagger
 * /documents/{id}/permissions:
 *   post:
 *     summary: Add user permission (editor or viewer) to a document
 *     tags: [Documents]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         description: Document ID
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [userId, role]
 *             properties:
 *               userId:
 *                 type: string
 *               role:
 *                 type: string
 *                 enum: [editor, viewer]
 *     responses:
 *       200:
 *         description: Permission added successfully
 *       400:
 *         description: Bad request or duplicate permission
 *       403:
 *         description: Only owner can modify permissions
 *       404:
 *         description: Document not found
 */
router.post('/:id/permissions', protect, addPermission);

/**
 * @swagger
 * /documents/{id}/permissions:
 *   delete:
 *     summary: Remove a user's permission from a document
 *     tags: [Documents]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         description: Document ID
 *         schema:
 *           type: string
 *       - in: query
 *         name: userId
 *         required: true
 *         description: ID of the user to remove
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Permission removed successfully
 *       403:
 *         description: Access denied
 *       404:
 *         description: Document or user not found
 */
router.delete('/:id/permissions', protect, removePermission);

/**
 * @swagger
 * /documents/{id}/audit-trail:
 *   get:
 *     summary: Get the audit trail (access and edit logs) for a document
 *     tags: [Documents]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         description: Document ID
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Audit trail retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 auditTrail:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       user:
 *                         type: object
 *                         properties:
 *                           _id:
 *                             type: string
 *                           name:
 *                             type: string
 *                       action:
 *                         type: string
 *                         example: \"edit\" | \"view\"
 *                       timestamp:
 *                         type: string
 *                         format: date-time
 *       403:
 *         description: Access denied
 *       404:
 *         description: Document not found
 */
router.get('/:id/audit-trail', protect, getAuditTrail);

/**
 * @swagger
 * /documents/{id}/rollback/{version}:
 *   post:
 *     summary: Rollback a document to a previous version
 *     tags: [Documents]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         description: Document ID
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: version
 *         description: Version number to rollback to
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Document rolled back successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: \"Rollback successful\"
 *                 document:
 *                   $ref: '#/components/schemas/Document'
 *       400:
 *         description: Invalid version number
 *       403:
 *         description: Access denied
 *       404:
 *         description: Document or version not found
 */
router.post('/:id/rollback/:version', protect, rollbackDocument);

/**
 * @swagger
 * /documents/{id}/versions:
 *   get:
 *     summary: Get all versions of a document
 *     tags: [Documents]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         description: Document ID
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: List of document versions
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 versions:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       version:
 *                         type: integer
 *                       content:
 *                         type: string
 *                       blockchainHash:
 *                         type: string
 *                       createdAt:
 *                         type: string
 *                         format: date-time
 *       403:
 *         description: Access denied
 *       404:
 *         description: Document not found
 */
router.get('/:id/versions', protect, getDocumentVersions);

/**
 * @swagger
 * /documents/{id}/branches:
 *   post:
 *     summary: Create a new branch for a document
 *     tags: [Documents]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         description: Document ID to branch
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [branchName]
 *             properties:
 *               branchName:
 *                 type: string
 *     responses:
 *       201:
 *         description: Branch created successfully
 *       400:
 *         description: Invalid input or branch already exists
 *       404:
 *         description: Document not found
 */
router.post('/:id/branches', protect, createBranch);

/**
 * @swagger
 * /documents/{id}/branches:
 *   get:
 *     summary: List all branches of a document
 *     tags: [Documents]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         description: Document ID
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: List of branches
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 branches:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       name:
 *                         type: string
 *                       createdAt:
 *                         type: string
 *                         format: date-time
 *       404:
 *         description: Document not found
 */
router.get('/:id/branches', protect, getBranches);

/**
 * @swagger
 * /documents/{id}/branches/merge:
 *   post:
 *     summary: Merge a document branch into the main or another branch
 *     tags: [Documents]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         description: Document ID
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [sourceBranch, targetBranch]
 *             properties:
 *               sourceBranch:
 *                 type: string
 *               targetBranch:
 *                 type: string
 *     responses:
 *       200:
 *         description: Branch merged successfully
 *       400:
 *         description: Merge conflict or invalid branches
 *       404:
 *         description: Document or branch not found
 */
router.post('/:id/branches/merge', protect, mergeBranch);

module.exports = router;
