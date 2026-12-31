# Lido automaticamente pelo gunicorn: vários pedidos ao mesmo tempo,
# para um vídeo tocando não travar o resto do site.
workers = 1
threads = 8
