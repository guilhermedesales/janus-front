import { api } from "./api";

//// login ////
interface LoginRequest{
    email: string;
    senha: string;
}

export async function login(data: LoginRequest){
    const response = await api.post('/auth/login', data);
    return response.data;
}

//// register ////

interface RegisterRequest{
    nome: string;
    email: string;
    senha: string;
}

export async function register(data: RegisterRequest){
    const response = await api.post('/usuarios/cadastro', data);
    return response.data;
}