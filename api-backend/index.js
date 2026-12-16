
import "dotenv/config";
import app from "./app.js";
import { pool, verificarConexion} from "./db/connection.js";

const PORT = process.env.PORT || 5001;


const iniciarServidor = async () => {

    try {

        await verificarConexion();

      
        app.listen(PORT, () => {
            console.log(
                `Servidor Mamma Mia disponible en http://localhost:${PORT}`
            );
        });

    } catch (error) {

        console.error(
            "No fue posible iniciar el servidor:",
            error.message
        );

        await pool.end();

        process.exitCode = 1;
    }
};

iniciarServidor();
