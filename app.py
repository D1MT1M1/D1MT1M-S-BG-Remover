from flask import Flask, request, send_file, jsonify
from flask_cors import CORS
from rembg import remove
import io
from PIL import Image

app = Flask(__name__)
CORS(app)

@app.route('/', methods=['GET'])
def health():
    return "API is running on Hugging Face!", 200

@app.route('/remove-bg', methods=['POST'])
def process_image():
    if 'file' not in request.files:
        return jsonify({"error": "No file"}), 400
    
    file = request.files['file']
    try:
        input_image = Image.open(file.stream)
        # Здесь памяти много, так что используем стандартную (лучшую) модель
        output_image = remove(input_image)
        
        img_io = io.BytesIO()
        output_image.save(img_io, 'PNG')
        img_io.seek(0)
        return send_file(img_io, mimetype='image/png')
    except Exception as e:
        return jsonify({"error": str(e)}), 500

if __name__ == '__main__':
    # Hugging Face по умолчанию ждет приложение на порту 7860
    app.run(host='0.0.0.0', port=7860)