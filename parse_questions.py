import os
import re
import json

def parse_txt(file_path):
    with open(file_path, 'r', encoding='utf-8') as f:
        content = f.read()
    
    # Pre-process content: remove form feeds and page numbers
    lines = content.split('\n')
    cleaned_lines = []
    for line in lines:
        stripped = line.strip()
        if '\x0c' in stripped:
            continue
        if stripped.isdigit() and int(stripped) < 35:
            continue
        cleaned_lines.append(line)
        
    cleaned_text = '\n'.join(cleaned_lines)
    
    # Match: (A/B/C/D)number[dot or space] at the start of a line
    pattern = r'^\s*\(([A-D])\)\s*(\d+)(?:\.|\s)'
    matches = list(re.finditer(pattern, cleaned_text, re.MULTILINE))
    
    # Filter matches sequentially from 1 to 300
    seq_matches = []
    expected_id = 1
    
    for m in matches:
        q_num = int(m.group(2))
        if q_num == expected_id:
            seq_matches.append(m)
            expected_id += 1
            
    print(f"Filtered to {len(seq_matches)} sequential matches.")
    
    questions = []
    for i in range(len(seq_matches)):
        start_idx = seq_matches[i].start()
        end_idx = seq_matches[i+1].start() if i + 1 < len(seq_matches) else len(cleaned_text)
        
        chunk = cleaned_text[start_idx:end_idx].strip()
        
        match = seq_matches[i]
        answer = match.group(1)
        q_num = int(match.group(2))
        
        header_len = match.end() - match.start()
        q_body = chunk[header_len:].strip()
        
        # Search for (A), (B), (C), (D) markers in the q_body
        opt_matches = list(re.finditer(r'\(([A-D])\s*\)', q_body))
        if not opt_matches:
            opt_matches = list(re.finditer(r'\(([A-D])\)', q_body))
            
        if len(opt_matches) >= 4:
            first_opt_start = opt_matches[0].start()
            question_text = q_body[:first_opt_start].strip()
            
            options = {}
            for j in range(len(opt_matches)):
                opt_char = opt_matches[j].group(1).strip()
                opt_start = opt_matches[j].end()
                opt_end = opt_matches[j+1].start() if j + 1 < len(opt_matches) else len(q_body)
                opt_val = q_body[opt_start:opt_end].strip()
                options[opt_char] = opt_val
                
            questions.append({
                "id": q_num,
                "question": question_text.replace('\n', ' ').strip(),
                "options": {
                    "A": options.get("A", "").replace('\n', ' ').strip(),
                    "B": options.get("B", "").replace('\n', ' ').strip(),
                    "C": options.get("C", "").replace('\n', ' ').strip(),
                    "D": options.get("D", "").replace('\n', ' ').strip()
                },
                "answer": answer
            })
        else:
            questions.append({
                "id": q_num,
                "question": q_body.replace('\n', ' ').strip(),
                "options": {"A": "", "B": "", "C": "", "D": ""},
                "answer": answer,
                "raw": q_body
            })
            
    return questions

def main():
    txt_path = "/home/pancala/Documents/tainan/114-a40-1.txt"
    if not os.path.exists(txt_path):
        print(f"Error: {txt_path} not found.")
        return
        
    questions = parse_txt(txt_path)
    print(f"Parsed {len(questions)} questions.")
    
    failures = [q for q in questions if "raw" in q]
    print(f"Failures: {len(failures)}")
    if failures:
        print("Failure questions:", [q['id'] for q in failures])
        
    # Create js directory if not exists
    os.makedirs("/home/pancala/Documents/tainan/js", exist_ok=True)
    
    # Save as js file defining global QUESTIONS const
    js_content = f"// Automatically generated from 114-a40-1.txt\nconst QUESTIONS = {json.dumps(questions, ensure_ascii=False, indent=2)};\n"
    
    js_path = "/home/pancala/Documents/tainan/js/questions.js"
    with open(js_path, "w", encoding="utf-8") as f:
        f.write(js_content)
    print(f"Successfully wrote {js_path}")

if __name__ == "__main__":
    main()
