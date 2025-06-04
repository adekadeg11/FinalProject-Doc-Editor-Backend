/**
 * @swagger
 * components:
 *  schemas:
 *     Document:
 *       type: object
 *       properties:
 *        _id:
 *          type: string
 *          description: Document ID
 *          example: 60d0fe4f5311236168a109ca
 *        title:
 *          type: string
 *          example: Sample Document
 *        content:
 *          type: string
 *          example: This is the content of the document.
 *        owner:
 *          type: object
 *          properties:
 *            _id:
 *              type: string
 *              example: 60d0fe4f5311236168a109cb
 *            name:
 *              type: string
 *              example: John Doe
 *            email:
 *              type: string
 *              example: john@example.com
 *        version:
 *          type: integer
 *          example: 3
 *        blockchainHash:
 *          type: string
 *          example: QmYwAPJzv5CZsnAztbCQY...
 *        permissions:
 *          type: array
 *          items:
 *            type: object
 *            properties:
 *              user:
 *                type: object
 *                properties:
 *                  _id:
 *                    type: string
 *                    example: 60d0fe4f5311236168a109cc
 *                  name:
 *                    type: string
 *                    example: Jane Smith
 *                  email:
 *                    type: string
 *                    example: jane@example.com
 *              role:
 *                type: string
 *                enum: [editor, viewer]
 *                example: editor
 *        createdAt:
 *          type: string
 *          format: date-time
 *          example: '2024-06-03T12:00:00Z'
 *        updatedAt:
 *          type: string
 *          format: date-time
 *          example: '2024-06-04T14:00:00Z'
 */
