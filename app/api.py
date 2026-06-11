import os


class TosquiAPI:
    def __init__(self):
        self.notes_path = os.path.expanduser("~/Documents/Toski Notes")

    def get_notes(self):
        if not os.path.exists(self.notes_path):
            os.makedirs(self.notes_path)

        notes = []
        for file_name in os.listdir(self.notes_path):
            if file_name.endswith(".md") or file_name.endswith(".txt"):
                notes.append(
                    {
                        "title": file_name.replace(".md", "").replace(".txt", ""),
                        "filename": file_name,
                    }
                )
        return notes

    def read_note(self, filename):
        file_path = os.path.join(self.notes_path, filename)
        if not os.path.exists(file_path):
            return "El archivo no existe."

        try:
            with open(file_path, "r", encoding="utf-8") as f:
                return f.read()
        except Exception as e:
            print(f"Error nativo al leer {filename}: {e}")
            return f"Error al cargar el contenido de la nota."

    def save_note(self, filename, content):
        file_path = os.path.join(self.notes_path, filename)
        try:
            with open(file_path, "w", encoding="utf-8") as f:
                f.write(content)
            return True  #
        except Exception as e:
            print(f"Error nativo al guardar {filename}: {e}")
            return False

    def create_note(self, title):

        filename = f"{title}.txt" if not title.endswith(".txt") else title
        file_path = os.path.join(self.notes_path, filename)

        if os.path.exists(file_path):
            return {"success": False, "message": "Ya existe una nota con ese nombre."}

        try:
            with open(file_path, "w", encoding="utf-8") as f:
                f.write("")
            return {"success": True, "filename": filename}
        except Exception as e:
            print(f"Error nativo al crear la nota {filename}: {e}")
            return {"success": False, "message": str(e)}

    def delete_note(self, filename):
        file_path = os.path.join(self.notes_path, filename)

        try:
            if os.path.exists(file_path):
                os.remove(file_path)
                return True
            return False
        except Exception as e:
            print(f"Error nativo al eliminar la nota {filename}: {e}")
            return False
