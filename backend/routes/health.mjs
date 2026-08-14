// health.mjs
import express from 'express'
import { checkMongoHealth } from '../configs/db.mjs';

const router = express.Router()

router.get('/', async(req, res) => {
    const mongo = await checkMongoHealth();

    res.status(200).json({
        status: 'ok',
        mongo,
        message: "server is running properlly",
        uptime: process.uptime(),
        timestap: new Date()
    });
});

export default router;