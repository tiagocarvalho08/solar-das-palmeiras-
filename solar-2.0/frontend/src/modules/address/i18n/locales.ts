export const addressEn = {
    title: 'Addresses',
    masterDataSubtitle: 'Manage postal codes database',
    importCsv: 'Import Data (CSV)',
    addAddress: 'Add Address',
    editAddress: 'Edit Address',
    fields: {
        cep: 'ZIP Code',
        logradouro: 'Street',
        bairro: 'Neighborhood',
        cidade: 'City',
        estado: 'State',
        pais: 'Country',
        numero: 'Number',
        complemento: 'Complement',
        apelido: 'Nickname',
    },
    actions: {
        searchCep: 'Search',
        save: 'Save',
        cancel: 'Cancel',
        select: 'Select Address',
    },
    errors: {
        cepNotFound: 'ZIP Code not found in master database',
        masterRequired: 'Please enter a valid ZIP Code first',
        numberRequired: 'Number is required',
    },
    placeholders: {
        mask: '00000-000',
        search: 'Search address...',
    }
};

export const addressPt = {
    title: 'Endereços',
    masterDataSubtitle: 'Importar base de endereços mestre',
    addAddress: 'Adicionar Endereço',
    importCsv: 'Importar Dados (CSV)',
    editAddress: 'Editar Endereço',
    fields: {
        cep: 'CEP',
        logradouro: 'Logradouro',
        bairro: 'Bairro',
        cidade: 'Cidade',
        estado: 'UF',
        pais: 'País',
        numero: 'Número',
        complemento: 'Complemento',
        apelido: 'Apelido (Ex: Casa, Trabalho)',
    },
    actions: {
        searchCep: 'Buscar',
        save: 'Salvar',
        cancel: 'Cancelar',
        select: 'Selecionar Endereço',
    },
    errors: {
        cepNotFound: 'CEP não encontrado na base mestre',
        masterRequired: 'Por favor informe um CEP válido primeiro',
        numberRequired: 'Número é obrigatório',
    },
    placeholders: {
        mask: '00000-000',
        search: 'Buscar endereço...',
    }
};
