FROM php:8.5-fpm-bookworm
RUN apt-get update \
    && apt-get install -y --no-install-recommends git unzip libicu-dev libpq-dev librdkafka-dev \
    && rm -rf /var/lib/apt/lists/* \
    && docker-php-ext-install -j4 intl pdo_pgsql \
    && pecl install rdkafka-6.0.5 \
    && docker-php-ext-enable rdkafka
COPY --from=composer:2 /usr/bin/composer /usr/bin/composer
WORKDIR /app
ENV COMPOSER_ALLOW_SUPERUSER=1

RUN pecl install xdebug-3.5.3 \
    && docker-php-ext-enable xdebug
COPY xdebug.ini /usr/local/etc/php/conf.d/zz-xdebug.ini
