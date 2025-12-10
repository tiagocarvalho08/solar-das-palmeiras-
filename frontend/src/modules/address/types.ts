export interface AddressMaster {
    id: string;
    cep: string;
    logradouro: string;
    bairro: string;
    cidade: string;
    estado: string;
    pais: string;
    ativo: boolean;
}

export interface Address {
    id: string;
    address_master_id: string;
    master?: AddressMaster;
    numero: string;
    complemento?: string;
    apelido?: string;
    ativo: boolean;
}
