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

## V5 — Contas
1. Crie um projeto Supabase e execute supabase.sql no SQL Editor.
2. No Render, Environment, configure SUPABASE_URL e SUPABASE_ANON_KEY (chave pública anon/publishable, nunca service_role).
3. No Supabase Authentication > URL Configuration, configure Site URL https://lukflixpro.onrender.com e Redirect URLs https://lukflixpro.onrender.com/conta.
4. Habilite o provedor Email e desligue "Confirm email" (a conta só com nome usa um e-mail interno). Contas só com nome não recuperam a senha.
5. Para Google, crie um OAuth Client Web no Google Cloud, usando a URL de callback indicada pelo Supabase como redirect URI autorizado. Insira Client ID e Client Secret em Authentication > Providers > Google no Supabase e habilite o provedor.
6. Acesse /conta. Contas e planos ficam no Supabase. O usuário não pode alterar seu plano. Pagamento, renovação automática e aplicação de benefícios ainda não implementados. Preços V4 preservados.
7. Substitua os arquivos dentro de LUKFLIXPRO_V4 no GitHub para manter o Root Directory atual. Não envie o ZIP diretamente.
