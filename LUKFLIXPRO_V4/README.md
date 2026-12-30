# LUKFLIXPRO

Plataforma de filmes e séries da LUKZORA, baseada no NexStream (licença MIT original em LICENSE).

## Render
Build: `pip install -r requirements.txt`
Start: `gunicorn --bind 0.0.0.0:$PORT app:app`
Defina ADMIN_PASSWORD nas variáveis de ambiente. O painel /admin usa usuário admin e essa senha. Sem senha configurada, o painel permanece bloqueado. Use HTTPS.

O catálogo utiliza arquivos locais em media/; hospedagem com disco efêmero não preserva uploads. Use somente conteúdo autorizado. Não inclui pagamentos nem contas de espectadores.

## Premium (V3)
Página /premium com planos de R$ 5,90/mês e R$ 19,99/ano. Pagamentos, anúncios, contas e controle de qualidade ainda não integrados. Não habilite cobrança antes de implementar confirmação segura de pagamentos e benefícios. Os campos opcionais PREMIUM_MONTHLY_URL e PREMIUM_YEARLY_URL são links HTTPS de consulta, não ativam assinaturas.

## V4 — Séries de Frutas
No painel /admin, selecione Série de Frutas e envie um episódio MP4 (por exemplo S01E01.mp4).
Use o mesmo título e categoria para os episódios seguintes. A série aparece no catálogo público,
na aba Séries de Frutas. As categorias existentes e os preços Premium foram preservados.

Para acessar o painel, defina ADMIN_PASSWORD no ambiente da hospedagem (não no GitHub).
Abra o endereço do site seguido de /admin, informe o usuário admin e a senha configurada.
Use HTTPS e não compartilhe a senha.
