import json

# -------------------------------------------
# RULES IMPLEMENTATION (based on your specs)
# -------------------------------------------

def pick_answer(item):
    """
    Priority for answer:
    1. answer (text)
    2. audio_url
    3. video_url
    """
    answer = item.get("answer", "").strip()
    audio = item.get("audio_url", "")
    video = item.get("video_url", "")

    if answer:
        return answer
    if audio:
        return audio
    if video:
        return video
    return ""


def convert_to_toon(fatwas):
    """
    TOON FORMAT:
    fatwas[n]{cheikh,title,question,answer}:
    """
    lines = []
    lines.append("fatwas[{}]{{cheikh,title,question,answer}}:".format(len(fatwas)))

    for item in fatwas:
        cheikh = item.get("cheikh", "")
        title = item.get("title", "")
        question = title  # your rule: question = title
        answer = pick_answer(item)

        line = f"{cheikh},{title},{question},{answer}"
        lines.append(line)

    return "\n".join(lines)


def convert_to_vsc(fatwas):
    """
    VSC FORMAT:
    cheikh,title,answer
    """
    lines = []
    for item in fatwas:
        cheikh = item.get("cheikh", "")
        title = item.get("title", "")
        answer = pick_answer(item)

        line = f"{cheikh},{title},{answer}"
        lines.append(line)

    return "\n".join(lines)


# -------------------------------------------
# MAIN PROGRAM
# -------------------------------------------

def main():
    input_file = "fatwa_metadata_normalized.json"          # <-- your JSON input file
    toon_output = "fatwas.toon.txt"     # <-- TOON output file
    vsc_output = "fatwas.vsc.txt"       # <-- VSC output file

    # Load data
    with open(input_file, "r", encoding="utf-8") as f:
        fatwas = json.load(f)

    # Convert
    toon_text = convert_to_toon(fatwas)
    vsc_text = convert_to_vsc(fatwas)

    # Save TOON
    with open(toon_output, "w", encoding="utf-8") as f:
        f.write(toon_text)

    # Save VSC
    with open(vsc_output, "w", encoding="utf-8") as f:
        f.write(vsc_text)

    print("✔ Conversion completed!")
    print("Generated files:")
    print(" -", toon_output)
    print(" -", vsc_output)


if __name__ == "__main__":
    main()
