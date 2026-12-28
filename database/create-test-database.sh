# Runs once, when the database container is created. The tests empty their tables, so they get their own database.
docker_process_sql <<SQL
CREATE DATABASE \`${MYSQL_DATABASE}_test\`;
GRANT ALL ON \`${MYSQL_DATABASE}_test\`.* TO '${MYSQL_USER}'@'%';
SQL
