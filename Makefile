.PHONY: init docs-export docs-import docs-init docs-migrate migrate fixtures test backend-check frontend-check frontend-e2e motion up down logs ps check

init:
	docker compose up -d --build --wait
	$(MAKE) migrate
	$(MAKE) fixtures
	$(MAKE) docs-init

# Knowledge base. Its database and migrations are independent of the product.
DOCS_MIGRATE = doctrine:migrations:migrate --configuration=packages/documents/migrations.yaml --em=docs --no-interaction --allow-no-migration

docs-init: docs-migrate
	docker compose exec -T backend php packages/documents/bin/init-key.php .env.local

# Copies stay in backend/var, outside Git. Import needs an empty knowledge base: make docs-import FILE=var/docs/<name>.json
docs-export:
	docker compose exec -T backend sh -ec 'mkdir -p var/docs && php bin/console vaxe:documents:export "var/docs/$$(date -u +%Y-%m-%d-%H%M%S).json"'

docs-import:
	docker compose exec -T backend php bin/console vaxe:documents:import "$(FILE)"

docs-migrate:
	docker compose exec -T backend php bin/console doctrine:database:create --connection=docs --if-not-exists
	docker compose exec -T backend php bin/console $(DOCS_MIGRATE)

migrate:
	docker compose exec -T backend php bin/console doctrine:migrations:migrate --no-interaction

fixtures:
	docker compose exec -T backend php bin/console doctrine:fixtures:load --append --group=AppFixtures --no-interaction

TEST_CONSOLE = docker compose exec -T -e APP_ENV=test backend php bin/console

test:
	$(TEST_CONSOLE) doctrine:database:create --if-not-exists
	$(TEST_CONSOLE) messenger:setup-transports async
	$(TEST_CONSOLE) doctrine:migrations:migrate --no-interaction
	$(TEST_CONSOLE) doctrine:schema:validate
	$(TEST_CONSOLE) doctrine:database:create --connection=docs --if-not-exists
	$(TEST_CONSOLE) $(DOCS_MIGRATE)
	$(TEST_CONSOLE) doctrine:schema:validate --em=docs
	docker compose exec -T -e APP_ENV=test backend php bin/phpunit

backend-check: test
	docker compose exec -T backend composer validate --strict
	docker compose exec -T backend php bin/console lint:container
	docker compose exec -T backend php bin/console doctrine:schema:validate
	docker compose exec -T backend vendor/bin/phpstan analyse --no-progress --memory-limit=512M

up:
	docker compose up -d --wait

down:
	docker compose down

logs:
	docker compose logs -f --tail=100

ps:
	docker compose ps

frontend-check: translations-check
	docker compose exec -T frontend pnpm typecheck
	docker compose exec -T frontend pnpm lint
	docker compose exec -T frontend pnpm format
	docker compose exec -T frontend pnpm test

frontend-e2e:
	docker compose run --rm --no-deps -T frontend sh -ec 'cd apps/web && node node_modules/playwright/cli.js install --with-deps --only-shell chromium webkit firefox && node --test tests/*.browser.mjs'

# make motion DO="check night", make motion DO="film night 1280 46..48/0.1"
motion:
	docker compose run --rm --no-deps -T frontend sh -ec 'cd apps/web && node node_modules/playwright/cli.js install --with-deps --only-shell chromium && node art/watch.mjs $(DO)'

check: backend-check frontend-check
	docker compose exec -T nginx wget -qO- http://127.0.0.1/api/v2/ru/cities/nha-trang/notes | grep -q '"items":'
	docker compose exec -T nginx wget -qO- http://127.0.0.1/api/v1/cities/nha-trang/notes | grep -q '"items":'
	docker compose config --quiet
	docker compose exec -T nginx nginx -t
	docker compose exec -T nginx wget -qO /dev/null http://127.0.0.1/
	docker compose exec -T nginx wget -qO- http://127.0.0.1/api/health | grep -q '"status":"ok"'
	docker compose exec -T backend php bin/console dbal:run-sql "SELECT postgis_version(), '[1,2]'::vector"
	docker compose exec -T redis redis-cli ping | grep -q PONG
	docker compose exec -T kafka /opt/kafka/bin/kafka-topics.sh --bootstrap-server kafka:9092 --list

WEB_CATALOG = frontend/apps/web/i18n/catalog.ts
.PHONY: translations translations-check
translations:
	@set -e; file=$$(mktemp); trap 'rm -f "$$file"' EXIT; \
	docker compose exec -T backend php bin/export-web.php > "$$file"; \
	cp "$$file" $(WEB_CATALOG)

translations-check:
	@docker compose exec -T backend php bin/export-web.php | diff -u $(WEB_CATALOG) -
