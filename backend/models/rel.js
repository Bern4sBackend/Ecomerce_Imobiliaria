const Usuario = require('./Usuario')
const Corretor = require('./Corretor')
const Categoria = require('./Categoria')
const Imovel = require('./Imovel')
const ImovelImagem = require('./ImovelImagem')
const ImovelVideo = require('./ImovelVideo')
const CrmLead = require('./CrmLead')
const Selecao = require('./Selecao')
const SelecaoImovel = require('./SelecaoImovel')

Usuario.hasOne(Corretor, {
    foreignKey: 'usuario_id',
    as: 'perfilCorretor',
    onDelete: 'RESTRICT'
})

Corretor.belongsTo(Usuario, {
    foreignKey: 'usuario_id',
    as: 'usuarioCorretor'
})

Categoria.hasMany(Imovel, {
    foreignKey: 'categoria_id',
    as: 'imoveisCategoria',
    onDelete: 'RESTRICT'
})

Imovel.belongsTo(Categoria, {
    foreignKey: 'categoria_id',
    as: 'categoriaImovel',
    onDelete: 'RESTRICT'
})

Corretor.hasMany(Imovel, {
    foreignKey: 'corretor_id',
    as: 'imoveisCorretor',
    onDelete: 'RESTRICT'
})

Imovel.belongsTo(Corretor, {
    foreignKey: 'corretor_id',
    as: 'corretorImovel',
    onDelete: 'RESTRICT'
})

Imovel.hasMany(ImovelImagem, {
    foreignKey: 'imovel_id',
    as: 'imagens',
    onDelete: 'CASCADE'
})

ImovelImagem.belongsTo(Imovel, {
    foreignKey: 'imovel_id',
    as: 'imovel',
    onDelete: 'CASCADE'
})

Imovel.hasOne(ImovelVideo, {
    foreignKey: 'imovel_id',
    as: 'video',
    onDelete: 'CASCADE'
})

ImovelVideo.belongsTo(Imovel, {
    foreignKey: 'imovel_id',
    as: 'imovel',
    onDelete: 'CASCADE'
})

Imovel.hasMany(CrmLead, {
    foreignKey: 'imovel_id',
    as: 'leadsCrm',
    onDelete: 'SET NULL'
})

CrmLead.belongsTo(Imovel, {
    foreignKey: 'imovel_id',
    as: 'imovelInteresse',
    onDelete: 'SET NULL'
})

Corretor.hasMany(Selecao, {
    foreignKey: 'corretor_id',
    as: 'selecoesCorretor',
    onDelete: 'RESTRICT'
})

Selecao.belongsTo(Corretor, {
    foreignKey: 'corretor_id',
    as: 'corretorSelecao',
    onDelete: 'RESTRICT'
})

Selecao.belongsToMany(Imovel, {
    through: SelecaoImovel,
    foreignKey: 'selecao_id',
    otherKey: 'imovel_id',
    as: 'imoveisSelecao'
})

Imovel.belongsToMany(Selecao, {
    through: SelecaoImovel,
    foreignKey: 'imovel_id',
    otherKey: 'selecao_id',
    as: 'selecoesImovel'
})

module.exports = {
    Usuario,
    Corretor,
    Categoria,
    Imovel,
    ImovelImagem,
    ImovelVideo,
    CrmLead,
    Selecao,
    SelecaoImovel
}
