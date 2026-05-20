    require('dotenv').config();

    const express = require('express');
    const { Pool } = require('pg');
    const cors = require('cors');
    const bcrypt = require('bcrypt');
    const jwt = require('jsonwebtoken');

    const app = express();

    app.use(express.json());
    app.use(cors());

    const pool = new Pool({
        user: process.env.DB_USER,
        host: process.env.DB_HOST,
        database: process.env.DB_NAME,
        password: process.env.DB_PASSWORD,
        port: process.env.DB_PORT
    });

    app.get('/', (req, res) => {
        res.json({ mensaje: 'API funcionando correctamente' });
    });


    // REGISTRO
    app.post('/auth/registro', async (req, res) => {
        try {
            const { email, password } = req.body;

            const saltRounds = Number(process.env.SALT_ROUNDS || 10);
            const hashedPassword = await bcrypt.hash(password, saltRounds);

            const result = await pool.query(
                'INSERT INTO api_users (email, password) VALUES ($1,$2) RETURNING id,email,creation_date',
                [email, hashedPassword]
            );

            res.status(201).json({
                mensaje: 'Usuario creado correctamente',
                usuario: result.rows[0]
            });

        } catch (error) {
            console.error(error);
            res.status(500).json({ error: "Error al registrar usuario: " + error.message });
        }
    });


    // LOGIN
    app.post('/auth/login', async (req, res) => {
        try {
            const { email, password } = req.body;

            const result = await pool.query(
                'SELECT * FROM api_users WHERE email = $1',
                [email]
            );

            if (result.rows.length === 0) {
                return res.status(401).json({ error: "Credenciales incorrectas" });
            }

            const usuario = result.rows[0];

            const esValida = await bcrypt.compare(password, usuario.password);

            if (!esValida) {
                return res.status(401).json({ error: "Credenciales incorrectas" });
            }

            const token = jwt.sign(
                { id: usuario.id },
                process.env.JWT_SECRET || 'secreto',
                { expiresIn: '2h' }
            );

            res.json({ token });

        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    });

    //--- MIDDLEWARE AUTENTICACIÓN
    const verificarToken = (req,res,next) => {
    //Extraer token de los headers
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    if (!token) {
            return res.status(401).json({ error: "Acceso denegado. Se requiere token de autorzación" });
    }
    try {
            //Validar si el token está vigente
            const verificado = jwt.verify(token,process.env.JWT_SECRET);
            req.user = verificado;
            next();
    } catch (error) {
            res.status(401).json({ error: "Token invalido o expirado" });
    }
    }

    // CLIENTES
    app.get('/clientes', async (req, res) => {
        try {
            const result = await pool.query('SELECT * FROM clientes ORDER BY id');
            res.json(result.rows);
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    });

       // CLIENTES
   app.get('/clientes/:id', async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!id) {
            return res.status(400).json({ mensaje: 'ID inválido' });
        }

        const result = await pool.query(
            'SELECT * FROM clientes WHERE id = $1',
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ mensaje: 'Cliente no encontrado' });
        }

        res.json(result.rows[0]);

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

    app.post('/clientes', verificarToken ,async (req, res) => {
        try {
            const { username, email } = req.body;

            if (!username || !email) {
                return res.status(400).json({ mensaje: 'Faltan datos' });
            }

            const result = await pool.query(
                'INSERT INTO clientes (username, email) VALUES ($1, $2) RETURNING *',
                [username, email]
            );

            res.json({
                mensaje: 'Cliente creado correctamente',
                cliente: result.rows[0]
            });

        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    });

        app.delete('/clientes/:id', verificarToken ,async (req, res) => {        
            try {
            const id = Number(req.params.id);

            if (!id) {
                return res.status(400).json({ mensaje: 'ID inválido' });
            }

            await pool.query('DELETE FROM pagos WHERE clientes_id = $1', [id]);
            await pool.query('DELETE FROM reservas WHERE cliente_id = $1', [id]);

            const result = await pool.query(
                'DELETE FROM clientes WHERE id = $1 RETURNING *',
                [id]
            );

            if (result.rowCount === 0) {
                return res.status(404).json({ mensaje: 'Cliente no encontrado' });
            }

            res.json({
                mensaje: 'Cliente eliminado correctamente',
                cliente: result.rows[0]
            });

        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    });


    // TIPOS HABITACIONES
    app.get('/tipos_habitaciones', async (req, res) => {
        try {
            const result = await pool.query('SELECT * FROM tipos_habitaciones');
            res.json(result.rows);
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    });

    app.post('/tipos_habitaciones', verificarToken, async (req, res) => {
        try {
            const { tipo } = req.body;

            if (!tipo) {
                return res.status(400).json({ mensaje: 'Falta tipo' });
            }

            const result = await pool.query(
                'INSERT INTO tipos_habitaciones (tipo) VALUES ($1) RETURNING *',
                [tipo]
            );

            res.json(result.rows[0]);

        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    });

    app.delete('/tipos_habitaciones/:id', verificarToken ,async (req, res) => {
        try {
            const id = Number(req.params.id);

            if (!id) {
                return res.status(400).json({ mensaje: 'ID inválido' });
            }

            await pool.query(
            'DELETE FROM reservas WHERE habitaciones_id IN (SELECT id FROM habitaciones WHERE tipo_id = $1)',
            [id]
        );

            await pool.query(
            'DELETE FROM habitaciones WHERE tipo_id = $1',
            [id]
        );

            const result = await pool.query(
            'DELETE FROM tipos_habitaciones WHERE id = $1 RETURNING *',
            [id]
        );
            if (result.rowCount === 0) {
                return res.status(404).json({ mensaje: 'Tipo no encontrado' });
            }

            res.json({
                mensaje: 'Tipo eliminado correctamente',
                tipo: result.rows[0]
            });

        } catch (error) {
            res.status(500).json({ error: error.message });

        }
    });


    // HABITACIONES
    app.get('/habitaciones', async (req, res) => {
        try {
            const result = await pool.query('SELECT * FROM habitaciones ORDER BY id');
            res.json(result.rows);
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    });


    // RESERVAS
    app.get('/reservas', async (req, res) => {
        try {
            const result = await pool.query('SELECT * FROM reservas ORDER BY id');
            res.json(result.rows);
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    });

    app.post('/reservas', verificarToken ,async (req, res) => {
        try {
            const { cliente_id, habitaciones_id, precio } = req.body;

            if (!cliente_id || !habitaciones_id || !precio) {
                return res.status(400).json({ mensaje: 'Faltan datos' });
            }

            const result = await pool.query(
                'INSERT INTO reservas (cliente_id, habitaciones_id, precio) VALUES ($1, $2, $3) RETURNING *',
                [cliente_id, habitaciones_id, precio]
            );

            res.json({
                mensaje: 'Reserva creada correctamente',
                reserva: result.rows[0]
            });

        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    });


    // PAGOS
    app.get('/pagos', async (req, res) => {
        try {
            const result = await pool.query('SELECT * FROM pagos ORDER BY id');
            res.json(result.rows);
        } catch (error) {
            res.status(500).json({ error: error.message });
        }
    });


    // SERVER
    app.listen(3000, () => {
        console.log('Servidor corriendo en http://localhost:3000');
    });