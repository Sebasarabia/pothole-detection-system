FROM php:8.4-apache@sha256:1811802e779f3f1926156ff8d1b299437cc161cd8272c2db0144bb79273fcff9

RUN apt-get update \
 && apt-get install -y --no-install-recommends libjpeg62-turbo-dev libpng-dev \
 && docker-php-ext-configure gd --with-jpeg \
 && docker-php-ext-install exif gd pdo_mysql \
 && rm -rf /var/lib/apt/lists/* \
 && a2enmod rewrite headers \
 && sed -ri 's#/var/www/html#/app/public#g' /etc/apache2/sites-available/000-default.conf \
 && sed -ri 's/^Listen 80$/Listen 8080/' /etc/apache2/ports.conf \
 && sed -ri 's/:80>/:8080>/' /etc/apache2/sites-available/000-default.conf \
 && printf 'ServerTokens Prod\nServerSignature Off\nServerName localhost\n<Directory /app/public>\n  AllowOverride All\n  Require all granted\n</Directory>\n' > /etc/apache2/conf-available/zz-pothole-detection.conf \
 && a2enconf zz-pothole-detection \
 && mv "$PHP_INI_DIR/php.ini-production" "$PHP_INI_DIR/php.ini" \
 && printf 'expose_php=Off\nmemory_limit=256M\npost_max_size=8M\n' > "$PHP_INI_DIR/conf.d/pothole-detection.ini"

WORKDIR /app
COPY config.php ./
COPY resources ./resources
COPY src ./src
COPY public ./public
RUN chown -R www-data:www-data public/uploads

USER www-data
EXPOSE 8080
HEALTHCHECK CMD ["php", "-r", "exit(@file_get_contents('http://127.0.0.1:8080/api/health') === false ? 1 : 0);"]
