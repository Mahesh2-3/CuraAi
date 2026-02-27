from app import app
from waitress import serve
import logging

if __name__ == '__main__':
    logging.basicConfig(level=logging.INFO, format='%(asctime)s %(levelname)s: %(message)s')
    logger = logging.getLogger('waitress')
    logger.setLevel(logging.INFO)
    
    print("Starting Waitress server on http://0.0.0.0:5001...")
    serve(app, host='0.0.0.0', port=5001)
