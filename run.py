import os
from main import app
from waitress import serve
import logging

if __name__ == '__main__':
    logging.basicConfig(level=logging.INFO, format='%(asctime)s %(levelname)s: %(message)s')
    logger = logging.getLogger('waitress')
    logger.setLevel(logging.INFO)
    
    port = int(os.environ.get("PORT", 5001))
    logger.info(f"Starting server on port {port}")
    serve(app, host='0.0.0.0', port=port)
