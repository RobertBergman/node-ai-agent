cmake_minimum_required(VERSION 3.0)
project(GPUTraining)

# Set C++ standard
set(CMAKE_CXX_STANDARD 14)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

# For CUDA example
find_package(CUDA REQUIRED)
find_package(CUBLAS REQUIRED)

# CUDA example
set(CUDA_SOURCES gpu_training_cuda.cu)
set(CUDA_HEADERS)

# Create CUDA executable
cuda_add_executable(gpu_training_cuda ${CUDA_SOURCES} ${CUDA_HEADERS})

# Link cuBLAS library
target_link_libraries(gpu_training_cuda ${CUBLAS_LIBRARIES})

# Set CUDA properties
set_target_properties(gpu_training_cuda PROPERTIES
    CUDA_STANDARD 11
    CUDA_STANDARD_REQUIRED ON
)

# PyTorch example
# Note: You need to download LibTorch and set the path
# Download from: https://pytorch.org/get-started/locally/
# Example: wget https://download.pytorch.org/libtorch/cpu/libtorch-shared-with-deps-1.9.0%2Bcpu.zip
#          unzip libtorch-shared-with-deps-1.9.0+cpu.zip

# Uncomment and set path to your LibTorch installation
# set(LIBTORCH_PATH "/path/to/libtorch")
# set(CMAKE_PREFIX_PATH ${LIBTORCH_PATH})

find_package(Torch REQUIRED)

# Create PyTorch executable
add_executable(gpu_training_pytorch gpu_training_pytorch.cpp)

# Link PyTorch libraries
target_link_libraries(gpu_training_pytorch ${TORCH_LIBRARIES})

# Include directories
target_include_directories(gpu_training_pytorch PRIVATE ${TORCH_INCLUDE_DIRS})

# Set properties
set_target_properties(gpu_training_pytorch PROPERTIES
    CXX_STANDARD 14
)

# Compiler-specific flags
if(MSVC)
    target_compile_options(gpu_training_pytorch PRIVATE /W4)
else()
    target_compile_options(gpu_training_pytorch PRIVATE -Wall -Wextra)
endif()

# Print compilation info
message(STATUS "CUDA found: ${CUDA_FOUND}")
message(STATUS "CUDA compiler: ${CUDA_NVCC_EXECUTABLE}")
message(STATUS "CUDA version: ${CUDA_VERSION_STRING}")
message(STATUS "PyTorch found: ${TORCH_FOUND}")
message(STATUS "LibTorch include dirs: ${TORCH_INCLUDE_DIRS}")
message(STATUS "LibTorch libraries: ${TORCH_LIBRARIES}")