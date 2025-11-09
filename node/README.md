# C++ GPU Training Examples

This directory contains two approaches to running deep learning training sessions on NVIDIA GPUs using C++:

## 1. Pure CUDA Approach (`gpu_training_cuda.cu`)

**Features:**
- Direct CUDA programming with cuBLAS
- Custom neural network implementation
- Manual memory management
- Low-level control over GPU operations

**Compilation:**
```bash
nvcc -o gpu_training_cuda gpu_training_cuda.cu -lcublas
```

**Requirements:**
- CUDA toolkit
- cuBLAS library
- NVIDIA GPU with compute capability 3.0+

**Pros:**
- Maximum control and optimization
- Minimal dependencies
- Best for custom algorithms

**Cons:**
- More complex to implement
- Manual gradient computation needed
- Longer development time

## 2. PyTorch C++ API Approach (`gpu_training_pytorch.cpp`)

**Features:**
- High-level neural network framework
- Automatic differentiation
- Built-in optimizers and loss functions
- Easy model saving/loading
- GPU/CPU device management

**Compilation:**
```bash
# First, download LibTorch from PyTorch website
# Extract to ./libtorch directory

g++ -o gpu_training_pytorch gpu_training_pytorch.cpp \
    -I./libtorch/include \
    -I./libtorch/include/torch/csrc/api/include \
    -L./libtorch/lib -ltorch -ltorch_cpu -lpthread
```

**Requirements:**
- PyTorch C++ API (LibTorch)
- CMake or manual compilation setup
- NVIDIA GPU with CUDA support (optional, will fall back to CPU)

**Pros:**
- Easy to implement and maintain
- Automatic differentiation
- Rich ecosystem of layers and optimizers
- Cross-platform compatibility

**Cons:**
- Larger binary size
- Less low-level control
- Dependency on PyTorch

## Hardware Requirements

**Minimum:**
- NVIDIA GPU with CUDA compute capability 3.0+
- 4GB+ GPU memory
- CUDA toolkit 9.0+
- Appropriate drivers

**Recommended:**
- NVIDIA GTX 1060/RTX 2060 or better
- 8GB+ GPU memory
- Latest CUDA toolkit
- Good CPU for data preprocessing

## Performance Tips

1. **Memory Management:**
   - Use batch processing to fit data in GPU memory
   - Implement memory pooling for frequent allocations
   - Monitor GPU memory usage

2. **Parallelism:**
   - Use multiple GPUs with data parallel training
   - Optimize thread blocks and grid dimensions
   - Use shared memory when appropriate

3. **Data Pipeline:**
   - Use pinned memory for faster CPU-GPU transfers
   - Implement asynchronous data loading
   - Preload data when possible

4. **Optimization:**
   - Use mixed precision training (FP16)
   - Implement gradient accumulation for large models
   - Use learning rate scheduling

## Example Usage

### For CUDA Example:
```cpp
// After compilation
./gpu_training_cuda
```

### For PyTorch Example:
```cpp
// After compilation
./gpu_training_pytorch
```

Both examples will:
1. Detect available GPU
2. Initialize neural network
3. Generate sample training data
4. Run training loop
5. Display progress and results

## Next Steps

1. **Data Loading:** Implement efficient data loaders for your specific dataset
2. **Model Architecture:** Design networks appropriate for your task
3. **Hyperparameter Tuning:** Experiment with learning rates, batch sizes, etc.
4. **Advanced Features:** Add checkpointing, early stopping, distributed training
5. **Integration:** Connect with existing C++ applications or systems

## Troubleshooting

**Common Issues:**
- CUDA out of memory: Reduce batch size or model size
- GPU not detected: Check drivers and CUDA installation
- Slow training: Optimize data pipeline and use larger batch sizes
- Numerical instability: Check for NaN/Inf values and gradient clipping

For more advanced implementations, consider:
- TensorRT integration for inference optimization
- NCCL for multi-GPU training
- Custom CUDA kernels for specific operations