.PHONY: build start stop logs env

build: env
	docker compose build api frontend

start: build
	docker compose up -d --wait postgres redis
	docker compose run --rm --no-deps api npm run prisma:migrate:deploy
	docker compose run --rm --no-deps api npm run prisma:seed
	docker compose up -d --wait api frontend

stop: env
	docker compose --profile worker down

logs: env
	docker compose logs -f api frontend

env:
	@test -f app/backend/.env || cp app/backend/.env.example app/backend/.env
	@test -f app/frontend/.env || cp app/frontend/.env.example app/frontend/.env
