.PHONY: init up down logs ps check

init:
	docker compose up -d --build --wait

up:
	docker compose up -d --wait

down:
	docker compose down

logs:
	docker compose logs -f --tail=100

ps:
	docker compose ps

check:
	docker compose config --quiet
	docker compose exec -T nginx nginx -t
	docker compose exec -T nginx wget -qO /dev/null http://127.0.0.1/
	docker compose exec -T nginx wget -qO- http://127.0.0.1/api/health | grep -q '"status":"ok"'
	docker compose exec -T backend composer validate --strict
	docker compose exec -T backend php bin/console lint:container
	docker compose exec -T backend php bin/console dbal:run-sql "SELECT postgis_version(), '[1,2]'::vector"
	docker compose exec -T redis redis-cli ping | grep -q PONG
	docker compose exec -T kafka /opt/kafka/bin/kafka-topics.sh --bootstrap-server kafka:9092 --list
	docker compose exec -T frontend pnpm typecheck
