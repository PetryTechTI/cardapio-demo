// ============================================================================
// CONFIGURACAO LOCAL DO SUPABASE — Cardápio Petry 3D
// ============================================================================
// ATENCAO: este arquivo NAO deve ser versionado (veja .gitignore).
// Copie este arquivo para assets/js/config.js e preencha com suas credenciais.
//
// IMPORTANTE: as credenciais antigas ja ficaram expostas no historico do git.
// ROTACIONE-as no painel do Supabase (gere um novo anon key) antes de usar
// este projeto em producao. Nao comite credenciais reais.
// ============================================================================

window.APP_CONFIG = {
  SUPABASE_URL: "https://SEU_PROJETO.supabase.co",
  SUPABASE_ANON_KEY: "SEU_ANON_KEY_AQUI",

  // Idioma fixo: apenas portugues (regra de produto: 100% portugues)
  idioma: "pt-BR",

  // Modalidades oferecidas por este restaurante
  aceitaMesa: true,
  aceitaDelivery: true,
  aceitaRetirada: false,

  // Modo Mesa (vitrine 3D/AR + comanda + split bill via ?mesa=X)
  modoMesa: true,

  // Pix do restaurante, preenchido pelo dono no painel admin
  pix: {
    // cpf | cnpj | celular | email | aleatoria
    tipo: "aleatoria",
    valor: "",
  },
};
