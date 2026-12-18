import "dotenv/config";
import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET || JWT_SECRET.length < 32) {
    throw new Error(
     "JWT_SECRET debe contener una clave secreta segura"
    );
}


//token autenticacion

export const generarToken = (usuario) => {

    return jwt.sign(
        {
            id: usuario.id,
            email: usuario.email,
            role: usuario.role
        },
        JWT_SECRET,
        {
            algorithm: "HS256",
            expiresIn: "2h"
        }
    );
};

export const verificarToken = (token) => {

    return jwt.verify(
        token,
        JWT_SECRET,
        {
            algorithms: ["HS256"]
        }
    );
};
