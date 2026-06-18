-- =============================================
-- CRM ClientesPRO — Schema MySQL (PlanetScale)
-- =============================================

CREATE TABLE clientes (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  codigo      VARCHAR(20)  NOT NULL UNIQUE,
  nome        VARCHAR(120) NOT NULL,
  email       VARCHAR(120),
  telefone    VARCHAR(20),
  cidade      VARCHAR(80),
  criado_em   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  atualizado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE pedidos (
  id           INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  cliente_id   INT UNSIGNED NOT NULL,
  codigo       VARCHAR(30)  NOT NULL UNIQUE,
  descricao    VARCHAR(255) NOT NULL,
  valor_total  DECIMAL(12,2) NOT NULL DEFAULT 0,
  valor_pago   DECIMAL(12,2) NOT NULL DEFAULT 0,
  vencimento   DATE NOT NULL,
  status       ENUM('pendente','parcial','quitado','atrasado') DEFAULT 'pendente',
  criado_em    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  atualizado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_pedido_cliente FOREIGN KEY (cliente_id) REFERENCES clientes(id) ON DELETE CASCADE
);

CREATE TABLE pagamentos (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  pedido_id  INT UNSIGNED NOT NULL,
  valor      DECIMAL(12,2) NOT NULL,
  observacao VARCHAR(255),
  criado_em  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_pag_pedido FOREIGN KEY (pedido_id) REFERENCES pedidos(id) ON DELETE CASCADE
);

CREATE TABLE transferencias (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  tipo       VARCHAR(60) NOT NULL,
  origem     VARCHAR(60) NOT NULL,
  destino    VARCHAR(60) NOT NULL,
  cliente_id INT UNSIGNED,
  valor      DECIMAL(12,2) NOT NULL,
  observacao VARCHAR(255),
  criado_em  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_tr_cliente FOREIGN KEY (cliente_id) REFERENCES clientes(id) ON DELETE SET NULL
);

CREATE TABLE kanban_cards (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  titulo     VARCHAR(120) NOT NULL,
  cliente_id INT UNSIGNED,
  valor      DECIMAL(12,2),
  coluna     ENUM('Novo','Em Andamento','Aguardando','Concluído') DEFAULT 'Novo',
  prioridade ENUM('Alta','Média','Baixa') DEFAULT 'Média',
  criado_em  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_kanban_cliente FOREIGN KEY (cliente_id) REFERENCES clientes(id) ON DELETE SET NULL
);