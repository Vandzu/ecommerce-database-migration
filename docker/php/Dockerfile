FROM php:8.3-fpm

# =========================
# Dependências do sistema
# =========================
RUN apt-get update && apt-get install -y \
    git \
    unzip \
    curl \
    libpq-dev \
    libzip-dev \
    && docker-php-ext-install pdo pdo_pgsql zip

# =========================
# Extensão MongoDB
# =========================
RUN pecl install mongodb \
    && docker-php-ext-enable mongodb

# =========================
# Node.js + npm (Node 20 LTS)
# =========================
RUN curl -fsSL https://deb.nodesource.com/setup_20.x | bash - \
    && apt-get install -y nodejs \
    && node -v \
    && npm -v

# =========================
# Composer
# =========================
COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

WORKDIR /var/www/html

# =========================
# Copia arquivos de dependência primeiro (cache)
# =========================
COPY composer.json composer.lock ./
COPY package.json package-lock.json* ./

# =========================
# Instala dependências backend e frontend
# =========================
RUN composer install \
    --no-dev \
    --optimize-autoloader \
    --no-interaction \
    --no-scripts

# =========================
# Copia o restante do projeto
# =========================
COPY . .

# =========================
# Build dos assets (Vite / React / Inertia)
# =========================
RUN npm run build

# =========================
# Permissões
# =========================
RUN chown -R www-data:www-data storage bootstrap/cache

EXPOSE 9000
CMD ["php-fpm", "-F"]
