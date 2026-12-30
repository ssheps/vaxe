# A working copy of a branch has a stand of its own: bin/stand. Its .env sends every command there.
# Without a stand, or for the knowledge base, a command would miss, so it stops here.
COPY = $(shell test -f .git && echo yes)
STAND = $(shell grep -s '^COMPOSE_PROJECT_NAME=' .env)
GOALS = $(or $(MAKECMDGOALS),init)
ifeq ($(COPY),yes)
ifneq ($(filter init docs-%,$(GOALS)),)
$(error Knowledge base lives on the common stand only. For the stand of this branch run: make stand)
endif
ifeq ($(STAND),)
ifneq ($(filter-out stand stands stand-stop stand-remove,$(GOALS)),)
$(error This branch has no stand yet. Run: make stand)
endif
endif
endif

.PHONY: stand stands stand-stop stand-remove phone phone-off init admin-key legal http-check docs-export docs-import docs-init docs-migrate migrate fixtures city-configs city-places city-places-fetch test backend-check frontend-check frontend-e2e motion up down logs ps check

init:
	docker compose up -d --build --wait
	$(MAKE) migrate
	$(MAKE) fixtures
	$(MAKE) city-configs
	$(MAKE) city-places
	$(MAKE) legal
	$(MAKE) admin-key
	$(MAKE) docs-init

# Rules: bin/docs read rules-branches
stand:
	@bin/stand up

stands:
	@bin/stand list

stand-stop:
	@bin/stand stop "$(NAME)"

stand-remove:
	@bin/stand remove "$(NAME)" "$(SURE)"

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

# Run after every edit of backend/resources/city-configs, on production too.
city-configs:
	docker compose exec -T backend php bin/console vaxe:city-config:import

# Streets, houses and places for the address search, from backend/resources/city-places.
city-places:
	docker compose exec -T backend php bin/console vaxe:city-places:import

# Agreements people accept, from backend/resources/legal. A published version never changes: add the next one.
legal:
	docker compose exec -T backend php bin/console vaxe:legal:import

# The admin area is closed until its own key is set. The key of vaxe-doc does not open it.
admin-key:
	docker compose exec -T backend php bin/init-admin-key.php .env.local

# Asks OpenStreetMap again: make city-places-fetch CITY=da-nang BOX=15.95,108.10,16.16,108.32 (south, west, north, east)
OVERPASS = curl -sSf --max-time 150 https://overpass-api.de/api/interpreter
city-places-fetch:
	@test -n "$(CITY)" -a -n "$(BOX)" || (echo "CITY and BOX are needed" && exit 1)
	mkdir -p backend/var/osm
	$(OVERPASS) -o backend/var/osm/$(CITY)-ways.json --data-urlencode 'data=[out:json][timeout:120];way[highway][name]($(BOX));out tags geom;'
	$(OVERPASS) -o backend/var/osm/$(CITY)-points.json --data-urlencode 'data=[out:json][timeout:120];(nwr["addr:housenumber"]["addr:street"]($(BOX));nwr[name][~"^(amenity|shop|tourism|leisure|natural|office|historic)$$"~"."]($(BOX)););out tags center;'
	docker compose exec -T backend php -d memory_limit=1G bin/console vaxe:city-places:pack $(CITY) var/osm/$(CITY)-ways.json var/osm/$(CITY)-points.json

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

# Opens the site to the local network, so use it at home and close it afterwards.
PHONE_HOST = $(shell ipconfig getifaddr en0 2>/dev/null)
phone:
	@test -n "$(PHONE_HOST)" || (echo "No Wi-Fi address found" && exit 1)
	PHONE_HOST=$(PHONE_HOST) docker compose -f compose.yaml -f compose.phone.yaml up -d --no-deps --wait frontend nginx
	@echo "Open on the phone: http://$(PHONE_HOST):$$(docker compose port nginx 80 | head -n 1 | sed 's/.*://')"

phone-off:
	docker compose up -d --no-deps --wait frontend nginx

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

check: backend-check frontend-check http-check

http-check:
	docker compose exec -T nginx wget -qO- http://127.0.0.1/api/v2/ru/cities/nha-trang/notes | grep -q '"items":'
	docker compose exec -T nginx wget -qO- http://127.0.0.1/api/v1/cities/nha-trang/notes | grep -q '"items":'
	docker compose exec -T nginx wget -qO- http://127.0.0.1/api/v2/ru/cities/da-nang/config | grep -q '"scene":"da-nang"'
	docker compose config --quiet
	docker compose exec -T nginx nginx -t
	docker compose exec -T nginx wget -qO /dev/null http://127.0.0.1/
	docker compose exec -T nginx wget -qO- http://127.0.0.1/api/health | grep -q '"status":"ok"'
	docker compose exec -T backend php bin/console dbal:run-sql "SELECT postgis_version(), '[1,2]'::vector"
	docker compose exec -T redis redis-cli ping | grep -q PONG
	# Stands of branches do without Kafka.
	! docker compose config --services | grep -qx kafka || \
		docker compose exec -T kafka /opt/kafka/bin/kafka-topics.sh --bootstrap-server kafka:9092 --list

WEB_CATALOG = frontend/apps/web/i18n/catalog.ts
.PHONY: translations translations-check
translations:
	@set -e; file=$$(mktemp); trap 'rm -f "$$file"' EXIT; \
	docker compose exec -T backend php bin/export-web.php > "$$file"; \
	cp "$$file" $(WEB_CATALOG)

translations-check:
	@docker compose exec -T backend php bin/export-web.php | diff -u $(WEB_CATALOG) -
