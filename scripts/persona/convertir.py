"""Pasa el modelo «selfie segmenter» de Google MediaPipe (Apache 2.0) a un archivo simple.

persona.bin: largo del encabezado (4 bytes), encabezado JSON con los pasos, y los pesos en 16 bits.
Fuente: https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite
"""
import json, sys
import numpy as np, tflite
from tflite import BuiltinOperator as Op

data = open(sys.argv[1], "rb").read()
model = tflite.Model.GetRootAsModel(data, 0)
graph = model.Subgraphs(0)
names = {value: key for key, value in vars(Op).items() if isinstance(value, int)}
shape = lambda index: [int(n) for n in graph.Tensors(index).ShapeAsNumpy()]

def floats(index):
    tensor = graph.Tensors(index)
    kind = np.float16 if tensor.Type() == tflite.TensorType.FLOAT16 else np.float32
    return model.Buffers(tensor.Buffer()).DataAsNumpy().view(kind).reshape(shape(index)).astype(np.float32)

constants, steps, weights = {}, [], []
size = 0

def keep(values):
    global size
    values = np.ascontiguousarray(values, np.float16).ravel()
    at = size
    weights.append(values)
    size += len(values)
    return [at, len(values)]

for i in range(graph.OperatorsLength()):
    op = graph.Operators(i)
    code = model.OperatorCodes(op.OpcodeIndex())
    name = names[max(code.BuiltinCode(), code.DeprecatedBuiltinCode())]
    a, *rest = [int(n) for n in op.InputsAsNumpy()]
    out = int(op.Outputs(0))
    if name == "DEQUANTIZE":
        constants[out] = floats(a)
        continue
    step = {"op": name, "in": a, "out": out, "from": shape(a)[1:], "to": shape(out)[1:]}
    if name == "CONV_2D":
        options = tflite.Conv2DOptions()
        options.Init(op.BuiltinOptions().Bytes, op.BuiltinOptions().Pos)
        w = constants[rest[0]]
        co = w.shape[0]
        # De 4 en 4 salidas, como las multiplica persona.c.
        step |= {"w": keep(w.reshape(co // 4, 4, -1).transpose(0, 2, 1)), "b": keep(constants[rest[1]]), "k": w.shape[1], "stride": options.StrideH()}
    elif name == "DEPTHWISE_CONV_2D":
        options = tflite.DepthwiseConv2DOptions()
        options.Init(op.BuiltinOptions().Bytes, op.BuiltinOptions().Pos)
        w = constants[rest[0]]
        step |= {"w": keep(w), "b": keep(constants[rest[1]]), "k": w.shape[1], "stride": options.StrideH()}
    elif name == "CUSTOM":
        step |= {"w": keep(constants[rest[0]]), "b": keep(constants[rest[1]])}
    elif name in ("ADD", "MUL"):
        step["with"] = rest[0]
    steps.append(step)

header = json.dumps({"input": int(graph.Inputs(0)), "steps": steps}, separators=(",", ":")).encode()
header += b" " * (-len(header) % 4)
with open("../../public/ar/persona/persona.bin", "wb") as file:
    file.write(np.uint32(len(header)).tobytes() + header + np.concatenate(weights).tobytes())
print(len(steps), "pasos", size, "pesos")
